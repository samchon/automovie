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
  const { ports, sites, boundaries, bands, seams, guides, controls, joins, lights, lines, outputs, webs, fragments } =
    assembly;
  const joined = keep(joins, ({ from, to }) => stands(from) && stands(to));
  const keptLights = lights && keep(lights, (light) => stands(light.at));
  const keptSites = sites && keep(sites, stands);
  const keptLines = lines && keep(lines, (line) =>
    stands(line.from.at) && stands(line.to.at) &&
    (line.through === undefined || line.through.every((pass) => stands(pass.at.at))),
  );
  // Preserve names that were never declared so the assembler still reports them.
  const jointStands = (id: string): boolean => !Object.hasOwn(joins, id) || Object.hasOwn(joined, id);
  return {
    ...assembly,
    joins: joined,
    ...(ports && { ports: keep(ports, stands) }),
    ...(keptSites && { sites: keptSites }),
    ...(boundaries && { boundaries: keep(boundaries, stands) }),
    ...(bands && {
      bands: keep(bands, (band) => "use" in band
        ? stands(band)
        : stands(band.at) && ("use" in band.axis ? stands(band.axis) : jointStands(band.axis.joint))),
    }),
    ...(webs && {
      webs: keep(webs, (web) => web.lines.every((line) => line.every(({ at }) => stands(at)))),
    }),
    ...(seams && { seams: seams.filter(({ a, b }) => stands(a) && stands(b)) }),
    ...(guides && { guides: guides.filter(({ a, b }) => stands(a) && stands(b)) }),
    ...(keptLights && { lights: keptLights }),
    ...(keptLines && { lines: keptLines }),
    ...(fragments && {
      fragments: fragments.flatMap((fragment) => {
        const uses = fragment.uses.filter((use) => !absent.has(typeof use === "string" ? use : use.use));
        if (fragment.uses.length && !uses.length) return [];
        return [{
          ...fragment,
          uses,
          ...(fragment.sites && sites && keptSites && {
            sites: fragment.sites.filter((id) => !Object.hasOwn(sites, id) || Object.hasOwn(keptSites, id)),
          }),
        }];
      }),
    }),
    ...(outputs && {
      outputs: outputs.filter(({ to }) => {
        if ("part" in to && typeof to.part === "string")
          return !absent.has(to.part) &&
            (!lines || !keptLines || !Object.hasOwn(lines, to.part) || Object.hasOwn(keptLines, to.part));
        if (to.type === "light" && lights !== undefined && keptLights !== undefined)
          return Object.hasOwn(keptLights, to.light) || !Object.hasOwn(lights, to.light);
        return true;
      }),
    }),
    ...(controls && {
      controls: keep(controls, (control) =>
        "use" in control
          ? stands(control)
          : !("joint" in control) || jointStands(control.joint)),
    }),
  };
}

function keep<Value>(
  rows: Readonly<Record<string, Value>>,
  holds: (value: Value) => boolean,
): Readonly<Record<string, Value>> {
  return Object.fromEntries(Object.entries(rows).filter(([, value]) => holds(value)));
}
