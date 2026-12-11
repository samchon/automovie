import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareHumanMaterialContactBody } from "../material-contact/geometry/prepareHumanMaterialContactBody";
import { prepareHumanMaterialContact } from "../material-contact/site/prepareHumanMaterialContact";
import { UP } from "../reference-frames/UP";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import type { IWornInstrumentVoice } from "./IWornInstrumentVoice";

/** Admit the displayed attachment and its real material contacts before playing. */
export function prepareSupportedInstrument(
  context: IAutoMovieMotionHumanActionContext,
  instrument: IAutoMovieMotionHumanPropReader,
  support: IAutoMovieMotionHumanPlay.ISupport,
): { mounting: IWornInstrumentVoice; contact: IAutoMovieMotionHumanPreparedContact } {
  const left: boolean = support.side === "left";
  const bone: AutoMovieHumanoidBone = support.type === "strap"
    ? "chest"
    : left ? "leftUpperLeg" : "rightUpperLeg";
  const region: AutoMovieHumanoidRegion = support.type === "strap"
    ? left ? "shoulderLeft" : "shoulderRight"
    : left ? "thighFrontLeft" : "thighFrontRight";
  const film: number = context.offset;
  const tolerance: number = AutoMovieEngineFilmTolerance.SITE;
  const refuse = (
    axis: string,
    value: unknown,
    reason: string,
    fix: string,
  ): never => {
    throw new AutoMovieMotionHumanRefusal({ kind: "affordance", axis, value, reason, fix });
  };
  function exactWear(reader: IAutoMovieMotionHumanPropReader): void {
    const wear = reader.wearerAt === undefined ? reader.prop.worn : reader.wearerAt(film);
    if (wear?.subject !== context.subject || wear.bone !== bone)
      refuse("support", reader.prop.subject, `the prop must ride the player's ${bone}`, "attach the model to the declared supporting bone before playing");
  }
  if (support.type === "lap" && context.entry.base.kind !== "seated")
    refuse("support", support, "thigh support requires a seated player", "seat the player before placing the instrument on the thigh");
  exactWear(instrument);
  const origin: IAutoMovieRigidTransform = instrument.frame(film);
  const anchor: IAutoMovieRigidTransform =
    prepareHumanFrame(context, { type: "link", link: bone })().at(0);
  const offset: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareRelative(anchor)(origin);
  let bearing: IAutoMovieMotionHumanPropReader = instrument;
  const bearingSite: string = support.type === "lap" ? support.site : support.shoulder;
  let bearingFrame: IAutoMovieRigidTransform = origin;
  if (support.type === "strap") {
    bearing = context.prop(support.strap);
    exactWear(bearing);
    const [a, b] = support.anchors;
    if (bearing.prop.subject === instrument.prop.subject || a.instrument === b.instrument || a.strap === b.strap)
      refuse("support.anchors", support.anchors, "the strap and instrument need two distinct connections", "name a separate strap and the two modeled ends of each object");
    bearingFrame = bearing.frame(film);
    for (const [index, joint] of support.anchors.entries()) {
      const axis: string = `support.anchors[${index}]`;
      const end = (reader: IAutoMovieMotionHumanPropReader, frame: IAutoMovieRigidTransform, id: string): IAutoMovieVector3 => {
        const named = reader.prop.affordances?.find(({ id: name }): boolean => name === id);
        return named === undefined
          ? refuse(axis, id, "the connection lacks a modeled attachment point", "name an affordance on the actual strap or instrument")
          : AutoMovieEngineRigidTransform.preparePoint(frame)(named.frame.translation);
      };
      const gap: number = AutoMovieEngineVector3.distance(
        end(instrument, origin, joint.instrument),
        end(bearing, bearingFrame, joint.strap),
      );
      if (gap > tolerance)
        refuse(axis, gap, "the actual strap end does not meet the instrument's anchor", "place the modeled ends within the film's site tolerance");
    }
  }
  const face = prepareHumanMaterialContact(bearing, bearingSite)(film, {
    frame: bearingFrame, posed: undefined, placed: undefined,
  });
  if (face === undefined)
    return refuse("support", bearingSite, "the bearing site has no finite material face", "name a sized face on the guitar rim or shoulder strap");
  const resolved = context.body.surfaces.regions[region];
  const shown: IAutoMovieRigidTransform = face.opening().frame;
  const bones = preparePoseBones(context.body, [resolved.bone])(context.entry.pose);
  const material: IAutoMovieMotionHumanContactWindow.IMaterial | undefined =
    prepareHumanMaterialContactBody(context.body, [resolved.bone], face.prepareContact())(bones, shown);
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(shown.rotation, UP);
  if (material === undefined || Math.abs(material.clearance) > tolerance || normal.y >= 0)
    return refuse("support", material?.clearance ?? bearingSite, "the bearing face must meet the upper exterior of the player without a gap or penetration", "align the actual rim or strap face against the player's supporting surface");
  return {
    mounting: { bone, offset },
    contact: {
      part: support.type === "lap" ? `${support.side}UpperLeg` : "chest",
      region,
      kind: "bear",
      support: face.support,
      start: 0,
      end: 1,
      load: 0,
      material,
    },
  };
}
