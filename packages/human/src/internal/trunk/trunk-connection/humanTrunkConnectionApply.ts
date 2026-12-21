import {
  AutoMovieGeometryViewOutline,
  AutoMovieGeometryViewOutlineRead,
  AutoMovieGeometryViewParallelAxis,
  AutoMovieGeometryViewParameter,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanSourceDefinition,
  IAutoMovieHumanTrunkConnection,
  IAutoMovieLoftContract,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_CONSTRUCTION_VIEW_METRES } from "../../construction/construction-view/HUMAN_CONSTRUCTION_VIEW_METRES";
import { humanConstructionViewOf } from "../../construction/construction-view/humanConstructionViewOf";
import { humanResultReason } from "../../result/humanResultReason";
import type { HumanTrunkConnectionScalar } from "./HumanTrunkConnectionScalar";
import { humanTrunkConnectionReplace } from "./humanTrunkConnectionReplace";

/**
 * Replace the named neck boundary only after preparing the unchanged old
 * sources. Preserve the world back profile at stations inside the last
 * section span when the neck moves the section centre off the midpoint.
 */
export function humanTrunkConnectionApply(
  definition: IAutoMovieHumanSourceDefinition,
  connection: IAutoMovieHumanTrunkConnection.IDefinition,
): IAutoMovieHumanSourceDefinition {
  if (definition.part === null || definition.view === null) return definition;
  try {
    const original: IAutoMovieViewPart = definition.part;
    const view: NonNullable<IAutoMovieHumanSourceDefinition["view"]> =
      definition.view;
    const at: number = connection.boundary.y;
    if (
      view.axis.type !== "parallel" ||
      original.fullness.kind !== "shoulder" ||
      original.fullness.departures !== undefined
    )
      throw new Error(
        "Trunk connection needs its existing parallel/common-shoulder source",
      );
    if (
      !original.front.positive.knots.some(
        (k: IAutoMovieViewPart.IKnot): boolean =>
          k.site === "neck" && k.station === at,
      )
    )
      throw new Error(
        "Canonical neck station does not equal the trunk's named connection",
      );
    const ends: IAutoMovieViewOutline.IEnds = {};
    if (original.pole === "bottom" || original.pole === "both")
      ends.bottom = original.stations[0]!;
    if (original.pole === "top" || original.pole === "both")
      ends.top = original.stations.at(-1)!;
    const inputs: IAutoMovieHumanTrunkConnection.IConnection["field"]["inputs"] =
      connection.field.inputs;
    function edge(
      outline: IAutoMovieViewPart.IOutline,
      q: number,
    ): IAutoMovieViewPart.IOutline {
      const jet: HumanTrunkConnectionScalar = inputs.extents[q]!;
      return humanTrunkConnectionReplace(
        outline,
        ends,
        at,
        q < 2 ? jet : [-jet[0], -jet[1], -jet[2]],
      );
    }
    const frame: IAutoMovieLoftSectionFrame = connection.boundary.frame;
    const first: IAutoMovieLoftSectionFrame = connection.boundary.frameSlopes;
    const second: IAutoMovieLoftSectionFrame =
      connection.boundary.frameCurvatures;

    // Match the stored metre partition exactly. Converting its knots back
    // to mm can change the last bit of the named station. For g(s) = c f(s/c)
    // the first derivative is unchanged and the second is divided by c.
    const c = HUMAN_CONSTRUCTION_VIEW_METRES;
    const back: IAutoMovieViewPart.IOutline = edge(original.front.negative, 2);
    const axis: typeof view.axis = {
      ...view.axis,
      origin: {
        ...view.axis.origin,
        x: humanTrunkConnectionReplace(view.axis.origin.x, {}, at * c, [
          frame.origin[0] * c,
          first.origin[0],
          second.origin[0] / c,
        ]),
      },
    };
    preserveBack(axis.origin.x, original.front.negative, back, ends, at);
    // The native part queries the original mm station. Its metre round trip
    // can land one ulp inside the previous quintic, where the neighbouring
    // curvature is already different. Retain the actual shared knot in mm.
    const x: IAutoMovieViewPart.IOutline = AutoMovieGeometryViewOutline.scale(
      axis.origin.x,
      1000,
      1000,
    );
    const index: number = axis.origin.x.knots.findIndex(
      (k: IAutoMovieViewPart.IKnot): boolean => k.station === at * c,
    );
    x.knots[index]!.station = at;
    const evaluated = AutoMovieGeometryViewParallelAxis.create(
      {
        x,
        y: AutoMovieGeometryViewOutline.scale(axis.origin.y, 1000, 1000),
        z: AutoMovieGeometryViewOutline.scale(axis.origin.z, 1000, 1000),
      },
      [axis.u.x, axis.u.y, axis.u.z],
      [axis.v.x, axis.v.y, axis.v.z],
    );
    if (!evaluated.success) throw new Error(humanResultReason(evaluated));
    const common: IAutoMovieViewPart.IOutline = original.fullness.shoulder;
    const shoulders: IAutoMovieViewPart.IQuarters<IAutoMovieViewPart.IOutline> =
      [0, 1, 2, 3].map((q: number): IAutoMovieViewPart.IOutline =>
        humanTrunkConnectionReplace(common, {}, at, inputs.shoulders[q]!),
      ) as IAutoMovieViewPart.IQuarters<IAutoMovieViewPart.IOutline>;
    const part: IAutoMovieViewPart = {
      ...original,
      stations: original.stations.filter(
        (station: number): boolean => station <= at,
      ),
      pole:
        original.pole === "both"
          ? "bottom"
          : original.pole === "top"
            ? undefined
            : original.pole,
      axis: { ...evaluated.value, parallel: axis },
      front: {
        positive: edge(original.front.positive, 0),
        negative: back,
      },
      side: {
        positive: edge(original.side.positive, 1),
        negative: edge(original.side.negative, 3),
      },
      fullness: { kind: "top", shoulders },
    };
    return {
      part,
      view: humanConstructionViewOf(part, axis),
      diagnostics: [...definition.diagnostics],
    };
  } catch (error: unknown) {
    const diagnostic: IAutoMovieLoftContract.IDiagnostic = {
      producer: "view.trunk",
      level: 2,
      contract: "canonical neck source",
      detail: error instanceof Error ? error.message : String(error),
    };
    return {
      part: null,
      view: null,
      diagnostics: [...definition.diagnostics, diagnostic],
    };
  }
}

/** The axis includes back landmarks between section knots. At those
 * landmarks X = axis + signed posterior extent, including both derivatives
 * in the common normalized parameter of humanTrunkAxisCreate.
 */
function preserveBack(
  axis: IAutoMovieViewPart.IOutline,
  before: IAutoMovieViewPart.IOutline,
  after: IAutoMovieViewPart.IOutline,
  ends: IAutoMovieViewOutline.IEnds,
  at: number,
): void {
  const c = HUMAN_CONSTRUCTION_VIEW_METRES;
  const index: number = before.knots.findIndex((k) => k.station === at);
  const lower = before.knots[index - 1];
  if (!lower) return;
  const interior = axis.knots.filter(
    (k) => k.station > lower.station * c && k.station < at * c,
  );
  if (!interior.length) return;
  const old = AutoMovieGeometryViewOutline.create(before, ends);
  const next = AutoMovieGeometryViewOutline.create(after, ends);
  if (!old.success) throw new Error(humanResultReason(old));
  if (!next.success) throw new Error(humanResultReason(next));
  const { parameter, domain } = old.value;
  const span: number = AutoMovieGeometryViewParameter.at(parameter, domain[1]) -
    AutoMovieGeometryViewParameter.at(parameter, domain[0]);
  for (const knot of interior) {
    const a = AutoMovieGeometryViewOutlineRead.at(old.value, knot.station / c);
    const b = AutoMovieGeometryViewOutlineRead.at(next.value, knot.station / c);
    if (!a.success) throw new Error(humanResultReason(a));
    if (!b.success) throw new Error(humanResultReason(b));
    if (!knot.jet || knot.jet.first === null || knot.jet.second === null)
      throw new Error("A posterior landmark needs both axis derivatives.");
    knot.value += c * (a.value.value - b.value.value);
    knot.jet.first += c * span * (a.value.parameterJet[0] - b.value.parameterJet[0]);
    knot.jet.second += c * span * span * (a.value.parameterJet[1] - b.value.parameterJet[1]);
  }
}
