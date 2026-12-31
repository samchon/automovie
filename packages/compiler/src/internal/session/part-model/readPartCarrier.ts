import { AutoMovieGeometryModel, type AutoMovieGeometryPartLaws } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMoviePartMount,
  IAutoMovieResult,
} from "@automovie/interface";

import { setOwnProperty } from "../../records/setOwnProperty";
import type { IPartModelKey } from "./IPartModelKey";
import { toRelativePartFinding } from "./toRelativePartFinding";

type Finding = IAutoMovieModelReader.Finding;
type Relative = IAutoMovieCompilerRegistry.IRelative<Finding>;

interface IAnswer {
  readonly placement?: AutoMovieGeometryPartLaws.Carrier;
  readonly measured?: IAutoMovieCompilerModelProvider.ICarrier["measured"];
}

/** A draw asks for named measures. Placement asks only for its frame and optional supports. */
export function readPartCarrier(
  context: IAutoMovieCompilerQueryContext,
  enclosing: IPartModelKey["scope"],
  mount: IAutoMoviePartMount,
  source: readonly (string | number)[],
  active: Set<string>,
  errors: Relative[],
  warnings: Relative[],
  names?: readonly string[],
): IAnswer | null {
  const service = context.request?.model;
  if (!service) return null;
  const { target, id } = mount.wearer;
  let scope = mount.wearer.scope;
  if (scope === undefined) {
    scope = enclosing;
    while (scope?.length && !context.member(target, id, scope))
      scope = scope.slice(0, -1);
  }
  const selected = { target, id, ...(scope?.length && { scope }) };
  const key = JSON.stringify([target, id, scope?.map(({ type, id }) => [type, id]) ?? []]);
  if (active.has(key)) {
    errors.push({
      domain: "compiler", producer: "partModel.compile", kind: "cycle", severity: "error",
      segments: [...source, "wearer"], path: "", sources: [], iterations: [], value: id,
      expected: "An independent carrier", reason: "A part mount depends on its own carrier chain.",
      fix: "Remove the circular mount.",
    });
    return null;
  }
  active.add(key);
  try {
    const carrying = AutoMovieGeometryModel.carry(service, selected, {
      names: names ?? [],
      site: !names && mount.target === "site" ? mount.id : null,
      solids: !names && !!mount.clear,
    });
    if (carrying) {
      const carrier = take(carrying);
      return names ? { measured: carrier.measured } : { placement: { carrier } };
    }
    if (names) {
      const sizes = take(service.product(selected, { type: "dimensions" }));
      if (!sizes) return null;
      const provenance = take(service.product(selected, { type: "provenance" }));
      if (!provenance) return null;
      const measured: Record<string, IAutoMovieCompilerModelProvider.IMeasure> = {};
      for (const name of names) {
        if (!Object.hasOwn(sizes, name) || !Object.hasOwn(provenance.units, name)) continue;
        const value = sizes[name];
        const unit = provenance.units[name];
        if (value !== undefined && unit !== undefined) setOwnProperty(measured, name, { value, unit });
      }
      return { measured };
    }
    const joints = take(service.product(selected, { type: "joints" }));
    if (!joints) return null;
    const affordances = mount.target === "site"
      ? take(service.product(selected, { type: "affordances" })) ?? []
      : [];
    if (!mount.clear) return { placement: { joints, affordances } };
    const solids = take(service.product(selected, { type: "solids" }));
    const features = take(service.product(selected, { type: "features" }));
    return { placement: { joints, affordances, ...(solids && { solids }), ...(features && { features }) } };
  } finally {
    active.delete(key);
  }

  function take<T, F>(result: IAutoMovieResult<T, IAutoMovieCompilerFinding<Finding>, F>): T | F {
    const relative = (finding: IAutoMovieCompilerFinding<Finding>): Relative => ({
      ...toRelativePartFinding(finding),
      via: [{ segments: [...source, "wearer"] }],
    });
    if (!result.success) errors.push(...result.errors.map(relative));
    if (result.warnings) warnings.push(...result.warnings.map(relative));
    return result.value;
  }
}
