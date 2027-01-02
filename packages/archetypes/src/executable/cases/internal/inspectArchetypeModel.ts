import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompiledModel,
  IAutoMovieError,
  IAutoMovieModelPlace,
  IAutoMovieModelPublication,
  IAutoMovieModelReader,
} from "@automovie/interface";

/**
 * Exercise the published physical model, every finite travel endpoint and
 * both corners of each site's domain. Admission has already checked the
 * winding, volume and closure of physical meshes.
 */
export function inspectArchetypeModel(
  compiler: Pick<AutoMovieCompiler, "model">,
  publication: IAutoMovieModelPublication,
  preparedReader?: IAutoMovieModelReader,
): string[] {
  const { model } = publication;
  const findings = inspectMass(model);
  let reader: IAutoMovieModelReader | null;
  if (preparedReader !== undefined) {
    reader = preparedReader;
  } else {
    const sites = model.affordances.map(({ id }) => id);
    const prepared = compiler.model.prepare(publication, {
      tables: ["site", "pose"],
      sites,
    });
    findings.push(...explain(prepared));
    reader = prepared.value;
  }
  if (reader === null) return findings;
  const freedoms = compiler.model.product(publication, { type: "freedoms" });
  findings.push(...explain(freedoms));
  for (const { id, axes } of reader.joints) {
    // One that follows others has no value of its own to choose.
    if (freedoms.value?.[id] === 0) continue;
    for (const [index, axis] of axes.entries()) {
      for (const limit of axis.range ?? []) {
        if (limit === (axis.home ?? 0)) continue;
        const coordinates = axes.map((other, i) => i === index ? limit : other.home ?? 0);
        const pose = reader.read({ type: "pose", state: { [id]: coordinates } });
        for (const reason of explain(pose))
          findings.push('"' + id + '" at ' + limit + ": " + reason);
      }
    }
  }
  for (const site of model.affordances) {
    const { id } = site;
    const spread = siteSpread(site);
    for (const share of spread.u || spread.v ? [0, 1] : [undefined]) {
      const read = reader.read({
        type: "site",
        state: {},
        id,
        u: spread.u ? share : undefined,
        v: spread.v ? share : undefined,
        placement: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
      });
      for (const reason of explain(read))
        findings.push('"' + id + '" at ' + share + ": " + reason);
    }
  }
  return findings;
}

/** The axes along which the surface of a site has an extent, from what the site states. */
function siteSpread(
  { surface, extent, outline, width, depth, height, length, radius }: IAutoMovieModelPlace,
): { u: boolean; v: boolean } {
  const points: readonly { readonly x: number; readonly z: number }[] | undefined =
    surface === undefined
      ? extent ?? outline
      : surface.type === "patch" ? surface.outline : surface.type === "line" ? surface.points : [];
  if (points !== undefined) {
    const wide = (axis: "x" | "z") => points.some((point) => point[axis] !== points[0]![axis]);
    return { u: wide("x"), v: wide("z") };
  }
  const disc = width === undefined && length === undefined && radius !== undefined;
  return {
    u: disc || width !== undefined || length !== undefined,
    v: disc || width !== undefined && (depth !== undefined || height !== undefined),
  };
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
