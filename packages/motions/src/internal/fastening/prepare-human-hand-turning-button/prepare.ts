import { AutoMovieEngineAffordanceArticulation, AutoMovieEngineAffordanceValidation, AutoMovieEngineQuaternion, AutoMovieEngineVector3, AutoMovieEngineRigidTransform, AutoMovieEnginePhysics } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanHandFastenButton, IAutoMovieVector3, IAutoMovieMotionHumanPropReader, IAutoMovieAffordance, IAutoMovieRigidTransform, IAutoMoviePhysicalShapeBounds } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

import type { IHumanTurningButton as IPrepareHumanHandTurningButtonHumanTurningButton } from "./IHumanTurningButton";
import { buttonAffordance } from "./buttonAffordance";
import { fixedFastenProp } from "../prepare-human-fasten-geometry/fixedFastenProp";
import { fastenSite as prepareHumanFastenGeometryFastenSite } from "../prepare-human-fasten-geometry/fastenSite";
import { admitFaces as prepareHumanHandTurningButtonAdmitFaces } from "./admitFaces";
import { blocked as prepareHumanHandTurningButtonBlocked } from "./blocked";
import { X as PREPARE_HUMAN_HAND_TURNING_BUTTON_X } from "./X";
import { UP as PREPARE_HUMAN_HAND_TURNING_BUTTON_UP } from "./UP";
import { frameOf as prepareHumanHandTurningButtonFrameOf } from "./frameOf";
import { certifyOpening as prepareHumanHandTurningButtonCertifyOpening } from "./certifyOpening";

/** Admit the continuous passage of a box on a hinge carried by a slider. */
export function prepare(
  context: IAutoMovieMotionHumanActionContext,
  fastener: IAutoMovieMotionHumanHandFastenButton,
  turn: IAutoMovieMotionHumanHandFastenButton.ITurn,
  direction: "close" | "open",
  time: number,
  wrist: IAutoMovieVector3,
  touch: number,
): IPrepareHumanHandTurningButtonHumanTurningButton {
  const { button, opposite }: IAutoMovieMotionHumanHandFastenButton = fastener;
  const subject: string | undefined = button.entity;
  if (subject === undefined || opposite === undefined || opposite.entity !== subject || opposite.site === button.site)
    return buttonAffordance(fastener, "the turning button needs two different faces on one prop");
  const reader: IAutoMovieMotionHumanPropReader = fixedFastenProp(
    context,
    subject,
    "fastener.button",
  );
  const { prop }: IAutoMovieMotionHumanPropReader = reader;
  const thumb: IAutoMovieAffordance = prepareHumanFastenGeometryFastenSite(
    reader,
    button.site,
    "fastener.button",
  );
  const index: IAutoMovieAffordance = prepareHumanFastenGeometryFastenSite(
    reader,
    opposite.site,
    "fastener.button",
  );
  const hinge: IAutoMovieAffordance = prepareHumanFastenGeometryFastenSite(
    reader,
    turn.hinge,
    "fastener.turn",
  );
  const slider: IAutoMovieAffordance | undefined = prop.affordances?.find(
    (site: IAutoMovieAffordance): boolean => site.id === hinge.rides,
  );
  if (hinge.kind !== "hinge" || hinge.follows !== undefined || slider?.kind !== "slider" ||
      slider.rides !== undefined || slider.follows !== undefined || !(slider.travel !== undefined && slider.travel > 0) ||
      prop.articulate === undefined || prop.poseAt !== undefined || prop.point !== undefined || prop.held !== undefined ||
      prop.tracks?.length || prop.tethers?.length ||
      prop.affordances?.some((site: IAutoMovieAffordance): boolean => site.follows?.id === hinge.id || site.follows?.id === slider.id))
    return buttonAffordance(turn.hinge, "the button hinge needs an independent fixed-frame slider and independent authored angles");
  const part: string | undefined = hinge.parts?.length === 1
    ? hinge.parts[0]
    : undefined;
  const box = prop.shapes?.find((shape) => shape.id === part);
  if (box?.kind !== "box" || !(box.halfExtents.y > 0 && box.halfExtents.y < Math.min(box.halfExtents.x, box.halfExtents.z)) ||
      prop.affordances?.some((site: IAutoMovieAffordance): boolean => site.id !== hinge.id && site.parts?.includes(box.id) === true))
    return buttonAffordance(turn.hinge, "the hinge must own one flat box collider");
  prepareHumanHandTurningButtonAdmitFaces(box, hinge, thumb, index);
  const opening: IAutoMovieAffordance = prepareHumanFastenGeometryFastenSite(
    reader,
    fastener.opening.site,
    "fastener.opening",
  );
  const { width, height, materialPart }: IAutoMovieAffordance = opening;
  if (fastener.opening.entity !== subject || opening.kind !== "aperture" ||
      !(width !== undefined && width > 0) || !(height !== undefined && height > 0) ||
      materialPart === undefined || opening.rides !== undefined || opening.follows !== undefined ||
      prop.affordances?.some((site: IAutoMovieAffordance): boolean => site.parts?.includes(materialPart) === true))
    return prepareHumanHandTurningButtonBlocked(opening.id, "the opening needs a stationary rectangular placket aperture on the same prop");

  const film: number = context.offset + time;
  const state: Readonly<Record<string, number>> = reader.state?.(film) ?? {};
  const sites: readonly IAutoMovieAffordance[] = prop.affordances!;
  const from: number | null = AutoMovieEngineAffordanceArticulation.travel(
    sites,
    state,
    slider.id,
  );
  const angleFrom: number | null = AutoMovieEngineAffordanceArticulation.travel(
    sites,
    state,
    hinge.id,
  );
  if (from === null || angleFrom === null)
    return buttonAffordance(turn.hinge, "the displayed slider or hinge state is outside its declared limits");
  const to: number = direction === "close"
    ? slider.travel
    : -(slider.reverse ?? 0);
  const angleTo: number = direction === "close" ? turn.closed : turn.open;
  const { minimum, maximum } = AutoMovieEngineAffordanceValidation.affordanceTravelRange(
    hinge,
  );
  const low: number = minimum ?? -Infinity;
  const high: number = maximum ?? Infinity;
  if (turn.open < low || turn.open > high || turn.closed < low || turn.closed > high)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "fastener.turn",
      value: turn,
      feasible: { kind: "range", minimum: low, maximum: high, unit: "deg" },
      reason: "both button angles must be within the hinge's stops",
      fix: "set the open and closed angles within the hinge's range",
    });

  const shift: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    slider.frame.rotation,
    PREPARE_HUMAN_HAND_TURNING_BUTTON_X,
  );
  const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    hinge.frame.rotation,
    PREPARE_HUMAN_HAND_TURNING_BUTTON_UP,
  );
  const pivot: IAutoMovieVector3 = hinge.frame.translation;
  const rotate: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> = AutoMovieEngineQuaternion.prepareAxisAngle(
    axis,
  );
  // The model composes the slider translation after the hinge's own turn
  // about its rest pivot (AutoMovieArchetypeArticulation.prepareMotion).
  function motion(share: number): IAutoMovieRigidTransform {
    const rotation: IAutoMovieRigidTransform["rotation"] = rotate(
      angleFrom! + (angleTo - angleFrom!) * share,
    );
    const displacement: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      pivot,
      AutoMovieEngineQuaternion.rotateVector(rotation, pivot),
    );
    return {
      position: AutoMovieEngineVector3.addScaled(
        displacement,
        shift,
        from! + (to - from!) * share,
      ),
      rotation,
    };
  }
  const world: ReturnType<typeof AutoMovieEngineRigidTransform.prepareCompose> =
    AutoMovieEngineRigidTransform.prepareCompose(reader.frame(film));
  const material: IAutoMovieRigidTransform = prepareHumanHandTurningButtonFrameOf(thumb);
  function frame(share: number): IAutoMovieRigidTransform {
    return AutoMovieEngineRigidTransform.prepareCompose(world(motion(share)))(
      material,
    );
  }
  const first: IAutoMovieRigidTransform = frame(0);
  const last: IAutoMovieRigidTransform = frame(1);
  if (AutoMovieEngineVector3.dot(
    AutoMovieEngineRigidTransform.prepareDirection(first)(PREPARE_HUMAN_HAND_TURNING_BUTTON_UP),
    AutoMovieEngineVector3.subtract(wrist, first.position),
  ) <= touch)
    return buttonAffordance(thumb.id, "the thumb face must point toward the approaching hand");
  const radial: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    box.transform.position,
    pivot,
  );
  const radius: number = AutoMovieEngineVector3.length(AutoMovieEngineVector3.cross(radial, axis)) +
    AutoMovieEngineVector3.length(box.halfExtents);
  const localShift: IAutoMovieVector3 = AutoMovieEngineRigidTransform.prepareLocalDirection(prepareHumanHandTurningButtonFrameOf(opening))(
    AutoMovieEngineVector3.scale(shift, to - from),
  );
  const angularTravel: number = (Math.abs(angleTo - angleFrom) * Math.PI / 180) * radius;
  const inOpening: ReturnType<typeof AutoMovieEngineRigidTransform.prepareRelative> =
    AutoMovieEngineRigidTransform.prepareRelative(prepareHumanHandTurningButtonFrameOf(opening));
  const bounds: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds> =
    AutoMovieEnginePhysics.preparePhysicalShapeBounds(box);
  prepareHumanHandTurningButtonCertifyOpening(
    opening.id,
    width,
    height,
    direction,
    {
      x: Math.abs(localShift.x) + angularTravel,
      y: Math.abs(localShift.y) + angularTravel,
      z: Math.abs(localShift.z) + angularTravel,
    },
    (share: number): IAutoMoviePhysicalShapeBounds.IResult =>
      bounds(inOpening(motion(share))),
  );
  return {
    subject,
    slider: slider.id,
    hinge: hinge.id,
    from,
    to,
    angleFrom,
    angleTo,
    thumb: button,
    index: opposite,
    indexLocal: AutoMovieEngineRigidTransform.prepareLocalPoint(material)(
      index.frame.translation,
    ),
    first,
    last,
    frame,
  };
}
