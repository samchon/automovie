import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IHumanFastenGeometry as IPrepareHumanFastenGeometryHumanFastenGeometry } from "./IHumanFastenGeometry";
import { OPPOSITION as PREPARE_HUMAN_FASTEN_GEOMETRY_OPPOSITION } from "./OPPOSITION";
import { X as PREPARE_HUMAN_FASTEN_GEOMETRY_X } from "./X";
import { buttonOpposite as prepareHumanFastenGeometryButtonOpposite } from "./buttonOpposite";
import { fastenAffordance } from "./fastenAffordance";
import { fastenSite as prepareHumanFastenGeometryFastenSite } from "./fastenSite";
import { fixedFastenProp } from "./fixedFastenProp";
import { flatButtonIndex } from "./flatButtonIndex";
import { flatButtonOpening } from "./flatButtonOpening";
import { outward as prepareHumanFastenGeometryOutward } from "./outward";

/** Port the fixed button and zip admissions into the hand command. */
export function prepare(
  context: IAutoMovieMotionHumanActionContext,
  fastener: IAutoMovieMotionHumanHand.IFastener,
  direction: "close" | "open",
  time: number,
  wrist: IAutoMovieVector3,
  touch: number,
): IPrepareHumanFastenGeometryHumanFastenGeometry {
  const thumbSite: IAutoMovieMotionFrameTargetSite =
    fastener.type === "zip" ? fastener.pull[0] : fastener.button;
  const axis: string = fastener.type === "zip"
    ? "fastener.pull"
    : "fastener.button";
  const subject: string | undefined = thumbSite.entity;
  if (subject === undefined)
    fastenAffordance(axis, thumbSite.site, "the fastener site needs a prop", "name its prop");
  const reader: IAutoMovieMotionHumanPropReader = fixedFastenProp(
    context,
    subject,
    axis,
  );
  const thumb: IAutoMovieAffordance = prepareHumanFastenGeometryFastenSite(
    reader,
    thumbSite.site,
    axis,
  );
  const id: string | undefined = fastener.type === "zip"
    ? fastener.articulation
    : thumb.rides;
  const slider: IAutoMovieAffordance | undefined = reader.prop.affordances?.find(
    (site: IAutoMovieAffordance): boolean => site.id === id,
  );
  if (
    slider?.kind !== "slider" ||
    slider.rides !== undefined ||
    slider.follows !== undefined ||
    slider.travel === undefined ||
    slider.travel <= 0 ||
    !(slider.parts?.length) ||
    thumb.rides !== slider.id ||
    thumb.follows !== undefined ||
    reader.prop.articulate === undefined
  )
    fastenAffordance(
      fastener.type === "zip" ? "fastener.articulation" : axis,
      id,
      "the moving face must ride an independent geometry slider with positive travel",
      "bind the fastener geometry and its working sites to the slider",
    );
  const min: number = -(slider.reverse ?? 0);
  const max: number = slider.travel;
  const from: number = reader.state?.(context.offset + time)?.[slider.id] ?? 0;
  // On the stock pouch increasing travel opens the coupled lips. The button
  // slider's upper stop is the fastened one.
  const to: number = fastener.type === "zip"
    ? (fastener.travel ?? (direction === "open" ? max : min))
    : direction === "close"
      ? max
      : min;
  if (to < min || to > max || from < min || from > max)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "fastener.travel",
      value: to < min || to > max ? to : from,
      feasible: { kind: "range", minimum: min, maximum: max, unit: "m" },
      reason: "the slider needs both travels within its stops",
      fix: "set its starting and ending travels within the slider's stops",
    });
  const deltaAxis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    slider.frame.rotation,
    PREPARE_HUMAN_FASTEN_GEOMETRY_X,
  );
  const initial: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    deltaAxis,
    from,
  );
  const localDelta: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    deltaAxis,
    to - from,
  );
  const frame: IAutoMovieRigidTransform = reader.frame(context.offset + time);
  const world: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    AutoMovieEngineRigidTransform.preparePoint(frame);
  const worldDirection: (direction: IAutoMovieVector3) => IAutoMovieVector3 =
    AutoMovieEngineRigidTransform.prepareDirection(frame);
  const first: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    thumb.frame.translation,
    initial,
  );
  const normal: IAutoMovieVector3 = prepareHumanFastenGeometryOutward(thumb);
  let opposite: IAutoMovieVector3;
  let indexSite: string | undefined;
  if (fastener.type === "zip") {
    // The former Operate.zip (154140829^, handling/internal/zip.ts) projects
    // both face normals onto the measured gap.
    // YKK specifies drawing the slider straight along the teeth.
    const target: IAutoMovieMotionFrameTargetSite = fastener.pull[1];
    if (target.entity !== subject || target.site === thumb.id)
      fastenAffordance(axis, fastener.pull, "the pull needs two distinct sites on one prop", "name its thumb and index faces");
    const index: IAutoMovieAffordance = prepareHumanFastenGeometryFastenSite(
      reader,
      target.site,
      axis,
    );
    const gap: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      thumb.frame.translation,
      index.frame.translation,
    );
    const width: number = AutoMovieEngineVector3.length(gap);
    if (
      index.rides !== slider.id ||
      index.follows !== undefined ||
      width <= touch ||
      AutoMovieEngineVector3.dot(gap, normal) < PREPARE_HUMAN_FASTEN_GEOMETRY_OPPOSITION * width ||
      AutoMovieEngineVector3.dot(gap, prepareHumanFastenGeometryOutward(index)) > -PREPARE_HUMAN_FASTEN_GEOMETRY_OPPOSITION * width
    )
      fastenAffordance(axis, fastener.pull, "the two pull faces must oppose along their gap and ride the same slider", "set each site's +Y outward along the line between the sites");
    opposite = AutoMovieEngineVector3.add(index.frame.translation, initial);
    indexSite = index.id;
  } else {
    const openingAxis: string = "fastener.opening";
    if (fastener.opening.entity !== reader.prop.subject)
      fastenAffordance(openingAxis, fastener.opening, "the opening must be on the button's prop", "name a stationary opening on the same prop");
    const opening: IAutoMovieAffordance = prepareHumanFastenGeometryFastenSite(
      reader,
      fastener.opening.site,
      openingAxis,
    );
    const shapes: readonly IAutoMoviePhysicalShape[] = reader.prop.shapes?.filter(
      (shape: IAutoMoviePhysicalShape): boolean => slider.parts!.includes(shape.id),
    ) ?? [];
    const shape: IAutoMoviePhysicalShape | undefined = shapes.length === 1
      ? shapes[0]
      : undefined;
    if (fastener.opposite === undefined) {
      opposite = prepareHumanFastenGeometryButtonOpposite(opening, shape, thumb, initial, localDelta, direction);
    } else {
      if (shape?.kind !== "box" || shape.halfExtents.y <= 0 ||
          shape.halfExtents.y >= Math.min(shape.halfExtents.x, shape.halfExtents.z))
        fastenAffordance(axis, thumb.id, "the slider needs one flat box for the named button faces", "bind a box that is thinnest along its local Y to the slider");
      const index: IAutoMovieAffordance = flatButtonIndex(
        reader,
        fastener.opposite,
        slider,
        shape,
        thumb,
      );
      flatButtonOpening(reader, opening, shape, initial, localDelta, direction);
      opposite = AutoMovieEngineVector3.add(index.frame.translation, initial);
      indexSite = index.id;
    }
    if (AutoMovieEngineVector3.dot(worldDirection(normal), AutoMovieEngineVector3.subtract(wrist, world(first))) <= touch)
      fastenAffordance(axis, thumb.id, "the button's working face points away from the approaching hand", "move the hand to the +Y side of the face");
  }
  return {
    subject,
    articulation: slider.id,
    from,
    to,
    thumb: world(first),
    index: world(opposite),
    delta: worldDirection(localDelta),
    forward: worldDirection(
      AutoMovieEngineQuaternion.rotateVector(
        thumb.frame.rotation,
        PREPARE_HUMAN_FASTEN_GEOMETRY_X,
      ),
    ),
    thumbSite: thumb.id,
    ...(indexSite === undefined ? {} : { indexSite }),
  };
}
