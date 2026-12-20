import {
  AutoMovieGeometryIllinois,
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryViewOutline,
  AutoMovieGeometryViewOutlineRead,
  AutoMovieGeometryViewParameter,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootSource,
  IAutoMovieHumanLegProximal,
  IAutoMovieHumanSourceDefinition,
  IAutoMovieViewOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanFootSourceAt } from "../../foot/foot-source/humanFootSourceAt";
import { humanFootSourcePrepare } from "../../foot/foot-source/humanFootSourcePrepare";
import { humanResultReason } from "../../result/humanResultReason";

/**
 * Constrain only the unmeasured pole-to-thigh outward source. The canonical
 * parent is level in its actual declared X/Z chart; the child reference and
 * contact must lie on the same unchanged straight femur run. The contact
 * matches a local parent exit, not the parent's global half breadth.
 */
export function humanLegProximalCreate(
  child: IAutoMovieViewPart,
  thigh: number,
  parent: IAutoMovieHumanLegProximal.IParent,
  outward: 1 | -1,
): IAutoMovieHumanLegProximal.IResult {
  const definition: IAutoMovieHumanSourceDefinition = parent.definition;
  if (definition.part === null || definition.view === null)
    throw new Error("Proximal leg needs its actual parent definition");
  const axis: typeof definition.view.axis = definition.view.axis;
  if (
    axis.type !== "parallel" ||
    axis.u.x !== 1 ||
    axis.u.y !== 0 ||
    axis.u.z !== 0 ||
    axis.v.x !== 0 ||
    axis.v.y !== 0 ||
    axis.v.z !== 1 ||
    axis.origin.y.parameter !== undefined ||
    axis.origin.y.knots.some(
      (knot: (typeof axis.origin.y.knots)[number]): boolean =>
        knot.value !== knot.station,
    )
  )
    throw new Error(
      "Proximal leg transfer needs the actual level X/Z parent with its identity height clock",
    );
  const owner: IAutoMovieHumanFootSource.ISource =
    humanFootSourcePrepare(definition.part);
  const section: IAutoMovieHumanFootSource.IStation =
    humanFootSourceAt(owner, parent.station);
  const frame: ReturnType<IAutoMovieViewPart["axis"]["at"]> =
    owner.part.axis.at(parent.station);
  if (
    Math.abs(frame.origin[1] - parent.station) > 1e-9 ||
    frame.u.some(
      (value: number, index: number): boolean => value !== [1, 0, 0][index],
    ) ||
    frame.v.some(
      (value: number, index: number): boolean => value !== [0, 0, 1][index],
    )
  )
    throw new Error(
      "Actual proximal parent frame differs from its level source declaration",
    );
  const reference: ReturnType<IAutoMovieViewPart["axis"]["at"]> =
    child.axis.at(thigh);
  const advance: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
    reference.v,
    reference.u,
  );
  const direction: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(
    reference.v,
    outward,
  );
  if (direction[2] === 0)
    throw new Error("Proximal lateral guide has no world lateral direction");
  function point(phi: number): AutoMovieVector3Tuple {
    const local: ReturnType<IAutoMovieHumanFootSource.IStation["phase"]> =
      section.phase(phi);
    return AutoMovieGeometrySolidVector.add(
      frame.origin,
      AutoMovieGeometrySolidVector.add(
        AutoMovieGeometrySolidVector.scale(frame.u, local.p[0]),
        AutoMovieGeometrySolidVector.scale(frame.v, local.p[1]),
      ),
    );
  }
  function residual(phi: number): number {
    return AutoMovieGeometrySolidVector.dot(
      AutoMovieGeometrySolidVector.sub(point(phi), reference.origin),
      reference.u,
    );
  }
  const start: number = direction[2] > 0 ? 0 : Math.PI;
  const phase: number | null = AutoMovieGeometryIllinois.root(
    residual,
    start,
    start + Math.PI,
    1e-9,
    100,
  );
  if (
    phase === null ||
    Math.abs(phase) === Infinity ||
    Math.abs(residual(phase)) > 1e-9
  )
    throw new Error(
      "Canonical hip section has no residual-checked femur lateral-plane contact",
    );
  const contactPoint: AutoMovieVector3Tuple = point(phase);
  const station: number =
    thigh +
      AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(contactPoint, reference.origin), advance);
  const childFrame: IAutoMovieHumanLegProximal.FrameJet | null =
    child.axis.jet?.(station) ?? null;
  const parentFrame: IAutoMovieHumanLegProximal.FrameJet | null =
    owner.part.axis.jet?.(parent.station) ?? null;
  if (childFrame === null || parentFrame === null || section.jet === null)
    throw new Error(
      "Proximal local parent transfer needs available physical2, not zero replacements",
    );
  const actual: ReturnType<IAutoMovieViewPart["axis"]["at"]> =
    child.axis.at(station);
  const d: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(
    actual.v,
    outward,
  );
  const radius: number = AutoMovieGeometrySolidVector.dot(
    AutoMovieGeometrySolidVector.sub(contactPoint, actual.origin),
    d,
  );
  if (
    station <= child.stations[0]! || station >= thigh || radius <= 0 ||
    Math.hypot(
      ...AutoMovieGeometrySolidVector.sub(contactPoint, AutoMovieGeometrySolidVector.add(actual.origin, AutoMovieGeometrySolidVector.scale(d, radius))),
    ) > 1e-9
  )
    throw new Error(
      "Actual hip contact is outside the unmeasured straight proximal leg interval",
    );
  const originalResult: IAutoMovieViewOutline.IResult =
    AutoMovieGeometryViewOutline.create(
      outward === 1 ? child.side.positive : child.side.negative,
      { bottom: child.stations[0]!, top: child.stations.at(-1)! },
    );
  if (!originalResult.success)
    throw new Error(humanResultReason(originalResult));
  const original: IAutoMovieViewOutline.IOutline = originalResult.value;
  if (
    original.knots.some(
      (knot: IAutoMovieViewPart.IKnot): boolean =>
        knot.station > child.stations[0]! && knot.station < thigh,
    )
  )
    throw new Error(
      "Proximal authoring cannot discard an existing named input before the thigh",
    );
  const change: [number, number] | null = AutoMovieGeometryViewParameter.jet(
    original.parameter,
    station,
  );
  if (change === null)
    throw new Error(
      "Proximal contact has no regular source-parameter change",
    );
  const span: number = original.spline.xs.at(-1)! - original.spline.xs[0]!;
  // Derived: the trunk fixes the crossing point. Copying its derivatives
  // makes the lateral guide tangent to the trunk and can invert the dome.
  // A straight radius in the leg's pole parameter stays positive up to
  // contact. The next Hermite span joins it C2 to the measured thigh.
  const slope: number =
    radius /
    (AutoMovieGeometryViewParameter.at(original.parameter, station) -
      original.spline.xs[0]!);
  const contact: IAutoMovieHumanLegProximal.IContact = {
    parent,
    owner,
    phase,
    point: contactPoint,
    station,
    outward,
    radius: [radius, slope * change[0], slope * change[1]],
    parentFrame,
    childFrame,
  };
  const jet: IAutoMovieViewPart.IKnot["jet"] = {
    first: outward * slope * span,
    second: 0,
  };
  const knots: IAutoMovieViewPart.IKnot[] = [
    { ...original.knots[0]!, jet },
    {
      site: "actual hip parent lateral contact",
      station,
      value: outward * radius,
      jet,
    },
  ];
  for (const knot of original.knots.filter(
    (value: IAutoMovieViewPart.IKnot): boolean => value.station >= thigh,
  )) {
    const readingResult = AutoMovieGeometryViewOutlineRead.at(
      original,
      knot.station,
    );
    if (!readingResult.success)
      throw new Error(humanResultReason(readingResult));
    const reading = readingResult.value;
    knots.push({
      ...knot,
      value: reading.value,
      jet: {
        first: reading.parameterJet[0] * span,
        second: reading.parameterJet[1] * span * span,
      },
    });
  }
  return { outline: { knots, parameter: original.parameter }, contact };
}
