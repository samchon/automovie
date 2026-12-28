import type { IAutoMoviePartAssembly, IAutoMoviePartRef } from "@automovie/interface";

/**
 * Leave out of an assembly whatever rests on a use that no choice lets stand: the joins, seams
 * and guides at it, what it would publish, and the controls of those joins.
 *
 * @param absent Names of the uses that do not stand, which `uses` lacks already.
 */
export function dropAbsentUses(
  assembly: IAutoMoviePartAssembly,
  absent: ReadonlySet<string>,
): IAutoMoviePartAssembly {
  const stands = (ref: IAutoMoviePartRef): boolean => !absent.has(ref.use);
  const { ports, sites, boundaries, bands, seams, guides, controls, joins, lights, lines, outputs } =
    assembly;
  const joined = keep(joins, ({ from, to }) => stands(from) && stands(to));
  const keptLights = lights && keep(lights, (light) => stands(light.at));
  return {
    ...assembly,
    joins: joined,
    ...(ports && { ports: keep(ports, stands) }),
    ...(sites && { sites: keep(sites, stands) }),
    ...(boundaries && { boundaries: keep(boundaries, stands) }),
    ...(bands && { bands: keep(bands, (band) => !("use" in band) || stands(band)) }),
    ...(seams && { seams: seams.filter(({ a, b }) => stands(a) && stands(b)) }),
    ...(guides && { guides: guides.filter(({ a, b }) => stands(a) && stands(b)) }),
    ...(keptLights && { lights: keptLights }),
    ...(lines && {
      lines: keep(
        lines,
        (line) =>
          stands(line.from.at) &&
          stands(line.to.at) &&
          (line.through === undefined ||
            line.through.every((pass) => stands(pass.at.at))),
      ),
    }),
    ...(outputs && {
      outputs: outputs.filter(({ to }) => {
        if ("part" in to && typeof to.part === "string") return !absent.has(to.part);
        if (to.type === "light" && lights !== undefined && keptLights !== undefined)
          return Object.hasOwn(keptLights, to.light) || !Object.hasOwn(lights, to.light);
        return true;
      }),
    }),
    ...(controls && {
      controls: keep(controls, (control) =>
        "use" in control
          ? stands(control)
          : !("joint" in control) ||
            Object.hasOwn(joined, control.joint) ||
            // A joint that was never there is a fault, which the assembler tells.
            !Object.hasOwn(joins, control.joint)),
    }),
  };
}

function keep<Value>(
  rows: Readonly<Record<string, Value>>,
  holds: (value: Value) => boolean,
): Readonly<Record<string, Value>> {
  return Object.fromEntries(Object.entries(rows).filter(([, value]) => holds(value)));
}
