import {
  AutoMovieEngineAffordanceArticulation,
  AutoMovieEngineAffordanceValidation,
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHandFastenButton,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePhysicalShapeBox,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanFastenGeometry } from "./prepareHumanFastenGeometry";

export namespace prepareHumanHandTurningButton {
  /** A button whose faces and collider share one rigid motion. */
  export interface IHumanTurningButton {
    subject: string;
    slider: string;
    hinge: string;
    from: number;
    to: number;
    angleFrom: number;
    angleTo: number;
    thumb: IAutoMovieMotionFrameTargetSite;
    index: IAutoMovieMotionFrameTargetSite;
    indexLocal: IAutoMovieVector3;
    first: IAutoMovieRigidTransform;
    last: IAutoMovieRigidTransform;
    frame(share: number): IAutoMovieRigidTransform;
  }

  /** Admit the continuous passage of a box on a hinge carried by a slider. */
  export function prepare(
    context: IAutoMovieMotionHumanActionContext,
    fastener: IAutoMovieMotionHumanHandFastenButton,
    turn: IAutoMovieMotionHumanHandFastenButton.ITurn,
    direction: "close" | "open",
    time: number,
    wrist: IAutoMovieVector3,
    touch: number,
  ): IHumanTurningButton {
    const { button, opposite }: IAutoMovieMotionHumanHandFastenButton = fastener;
    const subject: string | undefined = button.entity;
    if (subject === undefined || opposite === undefined || opposite.entity !== subject || opposite.site === button.site)
      return buttonAffordance(fastener, "the turning button needs two different faces on one prop");
    const reader: IAutoMovieMotionHumanPropReader = prepareHumanFastenGeometry.fixedFastenProp(
      context,
      subject,
      "fastener.button",
    );
    const { prop }: IAutoMovieMotionHumanPropReader = reader;
    const thumb: IAutoMovieAffordance = prepareHumanFastenGeometry.fastenSite(
      reader,
      button.site,
      "fastener.button",
    );
    const index: IAutoMovieAffordance = prepareHumanFastenGeometry.fastenSite(
      reader,
      opposite.site,
      "fastener.button",
    );
    const hinge: IAutoMovieAffordance = prepareHumanFastenGeometry.fastenSite(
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
    admitFaces(box, hinge, thumb, index);
    const opening: IAutoMovieAffordance = prepareHumanFastenGeometry.fastenSite(
      reader,
      fastener.opening.site,
      "fastener.opening",
    );
    const { width, height, materialPart }: IAutoMovieAffordance = opening;
    if (fastener.opening.entity !== subject || opening.kind !== "aperture" ||
        !(width !== undefined && width > 0) || !(height !== undefined && height > 0) ||
        materialPart === undefined || opening.rides !== undefined || opening.follows !== undefined ||
        prop.affordances?.some((site: IAutoMovieAffordance): boolean => site.parts?.includes(materialPart) === true))
      return blocked(opening.id, "the opening needs a stationary rectangular placket aperture on the same prop");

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
      X,
    );
    const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      hinge.frame.rotation,
      UP,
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
    const material: IAutoMovieRigidTransform = frameOf(thumb);
    function frame(share: number): IAutoMovieRigidTransform {
      return AutoMovieEngineRigidTransform.prepareCompose(world(motion(share)))(
        material,
      );
    }
    const first: IAutoMovieRigidTransform = frame(0);
    const last: IAutoMovieRigidTransform = frame(1);
    if (AutoMovieEngineVector3.dot(
      AutoMovieEngineRigidTransform.prepareDirection(first)(UP),
      AutoMovieEngineVector3.subtract(wrist, first.position),
    ) <= touch)
      return buttonAffordance(thumb.id, "the thumb face must point toward the approaching hand");
    const radial: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      box.transform.position,
      pivot,
    );
    const radius: number = AutoMovieEngineVector3.length(AutoMovieEngineVector3.cross(radial, axis)) +
      AutoMovieEngineVector3.length(box.halfExtents);
    const localShift: IAutoMovieVector3 = AutoMovieEngineRigidTransform.prepareLocalDirection(frameOf(opening))(
      AutoMovieEngineVector3.scale(shift, to - from),
    );
    const angularTravel: number = (Math.abs(angleTo - angleFrom) * Math.PI / 180) * radius;
    const inOpening: ReturnType<typeof AutoMovieEngineRigidTransform.prepareRelative> =
      AutoMovieEngineRigidTransform.prepareRelative(frameOf(opening));
    const bounds: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds> =
      AutoMovieEnginePhysics.preparePhysicalShapeBounds(box);
    certifyOpening(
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

  /** Require the broad face centres in the rest box, with outward normals. */
  function admitFaces(
    box: IAutoMoviePhysicalShapeBox,
    hinge: IAutoMovieAffordance,
    thumb: IAutoMovieAffordance,
    index: IAutoMovieAffordance,
  ): void {
    const point: ReturnType<typeof AutoMovieEngineRigidTransform.prepareLocalPoint> =
      AutoMovieEngineRigidTransform.prepareLocalPoint(box.transform);
    const turn: ReturnType<typeof AutoMovieEngineRigidTransform.prepareLocalDirection> =
      AutoMovieEngineRigidTransform.prepareLocalDirection(box.transform);
    const sign: number = Math.sign(point(thumb.frame.translation).y);
    for (const [site, face] of [
      [thumb, sign],
      [index, -sign],
    ] as const) {
      const local: IAutoMovieVector3 = point(site.frame.translation);
      const normal: IAutoMovieVector3 = turn(
        AutoMovieEngineQuaternion.rotateVector(site.frame.rotation, UP),
      );
      if (site.kind !== "surface" || site.rides !== hinge.id || site.follows !== undefined || site.materialPart !== box.id ||
          normal.y * face < 0.99 || Math.hypot(local.x, local.y - face * box.halfExtents.y, local.z) > AutoMovieEngineFilmTolerance.REFINEMENT)
        buttonAffordance(site.id, "both working sites must face outward from the opposite broad face centres of the hinged box");
    }
  }

  /**
   * Conservative advancement from FCL ae86ecde, `tbv_motion_bound_visitor-inl.h`
   * and `conservative_advancement_func_matrix-inl.h` (BSD-3-Clause). Translation
   * along each axis and angular travel times radius bound every box vertex.
   * A span must keep the box wholly off the placket plane or fully inside the
   * aperture's projection whenever it can touch the plane.
   */
  function certifyOpening(
    id: string,
    width: number,
    height: number,
    direction: "close" | "open",
    travel: IAutoMovieVector3,
    read: (share: number) => IAutoMoviePhysicalShapeBounds.IResult,
  ): void {
    const first: IAutoMoviePhysicalShapeBounds.IResult = read(0);
    const last: IAutoMoviePhysicalShapeBounds.IResult = read(1);
    const [back, front] = direction === "close" ? [first, last] : [last, first];
    if (back.max.z > 0 || front.min.z < 0)
      blocked(id, "the turning box must start and finish wholly on opposite sides of the placket");
    const film: number = AutoMovieEngineFilmTolerance.RIGID;
    const speed: number = Math.max(travel.x, travel.y, travel.z);
    let bounds: IAutoMoviePhysicalShapeBounds.IResult = first;
    for (let start: number = 0; start < 1;) {
      const { min, max }: IAutoMoviePhysicalShapeBounds.IResult = bounds;
      const axial: number = Math.max(min.z, -max.z);
      const across: number = Math.min(width / 2 + min.x, width / 2 - max.x) + film;
      const along: number = Math.min(min.y, height - max.y) + film;
      if (axial <= 0 && (across < 0 || along < 0))
        blocked(id, "the turning box exceeds the aperture's permitted intrusion");
      let end: number = 1;
      for (;;) {
        const span: number = end - start;
        if (axial > travel.z * span || (across >= travel.x * span && along >= travel.y * span)) break;
        end = start + span / 2;
        if (end === start || speed * (end - start) <= AutoMovieEngineFilmTolerance.REFINEMENT)
          blocked(id, "continuous clearance of the turning box cannot be established at the aperture");
      }
      start = end;
      if (start < 1) bounds = read(start);
    }
  }

  function frameOf(site: IAutoMovieAffordance): IAutoMovieRigidTransform {
    return { position: site.frame.translation, rotation: site.frame.rotation };
  }

  function buttonAffordance(value: unknown, reason: string): never {
    return prepareHumanFastenGeometry.fastenAffordance(
      "fastener.button",
      value,
      reason,
      "stage opposite faces on a hinged box carried by the slider",
    );
  }

  function blocked(id: string, reason: string): never {
    return prepareHumanFastenGeometry.fastenAffordance(
      "fastener.opening",
      id,
      reason,
      "align the crossing angle, extend the slider or widen the aperture",
    );
  }

  const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
}
