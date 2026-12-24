import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompiledModel,
  IAutoMovieError,
  IAutoMovieModelPublication,
} from "@automovie/interface";

/**
 * Exercise the published physical model, every finite travel endpoint and
 * both corners of each site's domain. Admission has already checked the
 * winding, volume and closure of physical meshes.
 */
export function inspectArchetypeModel(
  compiler: Pick<AutoMovieCompiler, "model">,
  publication: IAutoMovieModelPublication,
): string[] {
  const { model } = publication;
  const findings = inspectMass(model);
  const sites = model.affordances.map(({ id }) => id);
  const prepared = compiler.model.prepare(publication, {
    tables: ["site", "pose"],
    sites,
  });
  findings.push(...explain(prepared));
  const reader = prepared.value;
  if (reader === null) return findings;
  for (const { id, axes } of reader.joints) {
    if (model.affordances.find((site) => site.id === id)?.follows !== undefined)
      continue;
    for (const [index, axis] of axes.entries()) {
      for (const limit of axis.range ?? []) {
        if (limit === 0) continue;
        const coordinates = axes.map((_, i) => i === index ? limit : 0);
        const pose = reader.read({ type: "pose", state: { [id]: coordinates } });
        for (const reason of explain(pose))
          findings.push('"' + id + '" at ' + limit + ": " + reason);
      }
    }
  }
  for (const { id, kind = "site", surface, symmetry, width, depth, height, length } of model.affordances) {
    if ((kind === "bar" || kind === "handle" || kind === "rein") && symmetry === undefined)
      findings.push('"' + id + '": ' + kind + " affordance is missing declared symmetry");
    const linear = ["bar", "handle", "ledge", "rein"].includes(kind);
    const area = ["seat", "surface", "pedal", "stirrup", "aperture", "cavity"].includes(kind);
    const across = linear ? length : area ? width : undefined;
    const second = kind === "aperture" ? height : area ? depth : undefined;
    const spread = kind === "site" && surface !== undefined && surface.type !== "point";
    for (const share of across === undefined && second === undefined && !spread ? [undefined] : [0, 1]) {
      const site = reader.read({
        type: "site",
        state: {},
        id,
        u: across === undefined && !spread ? undefined : share,
        v: second === undefined && !spread ? undefined : share,
        placement: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
      });
      for (const reason of explain(site))
        findings.push('"' + id + '" at ' + share + ": " + reason);
    }
  }
  return findings;
}

/** The parts weigh what the model weighs. */
function inspectMass(model: IAutoMovieModelPublication.IRest): string[] {
  const properties: IAutoMovieCompiledModel.IMassProperties | null =
    model.properties;
  if (properties === null) return [];
  const { mass, centerOfMass, inertia } = properties;
  // Compiled solid mass/inertia sums can overflow to Infinity on degenerate volumes.
  const overflows: boolean = [
    mass,
    ...Object.values(centerOfMass),
    ...Object.values(inertia),
  ].some((value: number): boolean => Math.abs(value) === Infinity);
  if (overflows || mass <= 0)
    return [`its mass of ${mass} kg has no finite centre and inertia`];
  let sum: number = 0;
  for (const part of Object.values(model.masses)) sum += part;
  return Math.abs(sum - mass) <= 1e-9 * mass
    ? []
    : [`its parts weigh ${sum} kg, not its ${mass} kg`];
}

function explain(result: {
  success: boolean;
  errors?: readonly IAutoMovieError[];
}): string[] {
  return (result.errors ?? []).map(
    (error: IAutoMovieError): string => `${error.path}: ${error.reason}`,
  );
}
