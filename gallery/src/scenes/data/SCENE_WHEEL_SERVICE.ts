import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";

import type {
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanProp,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, object, person, scene, to }: typeof SceneBuild = SceneBuild;
const { add, subtract }: typeof AutoMovieGeometryVector3 = AutoMovieGeometryVector3;
const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const HUB_AT: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** A wrench parked on its side between uses and clear of either work path. */
const WRENCH_PARK: IAutoMovieVector3 = { x: 0.5, y: 0.033, z: -0.48 };
const WRENCH_ROTATION = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };
const WHEEL_MARK = to(0.64, 0);
const JACK_MARK = to(0.22, 0.54);
const WORK = { approachSeconds: 0.65, strokeSeconds: 0.86, returnSeconds: 0.6 };
const KNEEL = {
  kind: "both" as const,
  knee: "right" as const,
  step: 0.45,
  lower: 0.5,
  settle: 0.35,
  hold: 0.2,
  rise: false,
  posture: {},
};
const RISE = {
  lead: "right" as const,
  route: [
    { stage: "squat" as const, seconds: 0.8, posture: { trunk: { pitch: 25 }, both: { hip: 105, knee: 110 } } },
    { stage: "stood" as const, seconds: 0.8, posture: { trunk: { pitch: 0 } } },
  ] as const,
};

function socket(entity: string, site: string): IAutoMovieMotionFrameTargetSite & { entity: string } {
  return { type: "site", entity, site };
}

/** Keep the placed root in the carrier's authored material frame. */
function mount(
  position: IAutoMovieVector3,
  prop: string,
  point: string,
  carrier: IAutoMovieVector3,
  site: IAutoMovieTransform,
): IAutoMovieMotionHumanProp.IMounted {
  return {
    prop,
    point,
    offset: AutoMovieGeometryRigidTransform.prepareRelative({
      position: add(carrier, site.translation), rotation: site.rotation,
    })({ position, rotation: IDENTITY }),
  };
}

const WHEEL_SERVICE_ABOUT: SceneBuild.IAbout = {
  id: "wheel-service",
  title: "Changing a tyre",
  summary: "A kneeling mechanic loosens the hub fastener, raises the jack and lifts the wheel out with both hands. The mechanic seats it again, lowers the jack and tightens the fastener.",
  setting: "work",
  roles: { mechanic: "mechanic" },
  needs: [],
  view: "three-quarter",
  distance: 3.2,
};

/** One virtual service rig with a visible, reversible custody chain. */
export const SCENE_WHEEL_SERVICE: IScene = SceneBuild.lazyScene(
  WHEEL_SERVICE_ABOUT,
  (compiler) => {
    const hub = ArchetypeRegistry.build("createWheelHub", { mass: 5 }, undefined, compiler);
    const jack = ArchetypeRegistry.build("createServiceJack", { mass: 4.8 }, undefined, compiler);
    const wheel = ArchetypeRegistry.build("createServiceWheel", { mass: 18 }, undefined, compiler);
    const fastener = ArchetypeRegistry.build("createWheelFastener", { mass: 0.24 }, undefined, compiler);
    const hubLift = hub.affordance("liftPoint").frame;
    const jackSaddle = jack.affordance("saddle").frame;
    const hubWheel = hub.affordance("mount").frame;
    const hubFastener = hub.affordance("fastenerMount").frame;
    const jackAt: IAutoMovieVector3 = subtract(hubLift.translation, jackSaddle.translation);
    const wheelAt: IAutoMovieVector3 = subtract(hubWheel.translation, wheel.affordance("mount").frame.translation);
    const fastenerAt: IAutoMovieVector3 = subtract(hubFastener.translation, fastener.affordance("mount").frame.translation);
    return scene(
      WHEEL_SERVICE_ABOUT,
      "wheel-service",
      [person("mechanic", "m1", WHEEL_MARK.x, WHEEL_MARK.z, 270, [
        act("kneel", KNEEL),
        act("pickUp", { prop: "wrench", hand: "right", handle: "grip", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
        act("turnFastener", {
          ...WORK, fastener: socket("fastener", "drive"), wrench: socket("wrench", "drive"),
          side: "right", angle: -90, clearance: 0.045,
        }, { anchor: "loosen" }),
        act("putDown", { type: "world", prop: "wrench", hand: "right", to: WRENCH_PARK, yaw: 0, rotation: WRENCH_ROTATION, carry: 0.45, releaseSeconds: 0.2, release: 0.35, setback: 0.05, retreat: 0.05 }),
        act("getUp", RISE),
        act("walk", { to: JACK_MARK, face: 205 }),
        act("kneel", KNEEL),
        act("crankJack", { ...WORK, side: "right", handle: socket("jack", "handle"), angle: 150 }, { anchor: "raise" }),
        act("getUp", RISE),
        act("walk", { to: WHEEL_MARK, face: 270 }),
        act("kneel", KNEEL),
        act("takeFromCarrier", { prop: "wheel", hand: "right", handle: "gripRight", lift: 0, reach: 0.45 }),
        act("reseatWheel", {
          hub: socket("hub", "mount"), wheel: socket("wheel", "mount"), lead: "right",
          support: "gripLeft", clearance: 0.082, braceSeconds: 0.6, extractSeconds: 0.7,
          holdSeconds: 0.35, installSeconds: 0.7, releaseSeconds: 0.45,
        }, { anchor: "wheel" }),
        act("getUp", RISE),
        act("walk", { to: JACK_MARK, face: 205 }),
        act("kneel", KNEEL),
        act("crankJack", { ...WORK, side: "right", handle: socket("jack", "handle"), angle: -150 }, { anchor: "lower" }),
        act("getUp", RISE),
        act("walk", { to: WHEEL_MARK, face: 270 }),
        act("kneel", KNEEL),
        act("pickUp", { prop: "wrench", hand: "right", handle: "grip", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
        act("turnFastener", {
          ...WORK, fastener: socket("fastener", "drive"), wrench: socket("wrench", "drive"),
          side: "right", angle: 90, clearance: 0.045,
        }, { anchor: "tighten" }),
        act("putDown", { type: "world", prop: "wrench", hand: "right", to: WRENCH_PARK, yaw: 0, rotation: WRENCH_ROTATION, carry: 0.45, releaseSeconds: 0.2, release: 0.35, setback: 0.05, retreat: 0.05 }),
        act("getUp", RISE),
      ])],
      [
        { ...object("jack", "createServiceJack", undefined, jackAt.x, jackAt.z, 0, jackAt.y, { mass: 4.8 }), fixed: true },
        {
          ...object("hub", "createWheelHub", undefined, HUB_AT.x, HUB_AT.z, 0, HUB_AT.y, { mass: 5 }),
          mounted: mount(HUB_AT, "jack", "saddle", jackAt, jackSaddle),
        },
        {
          ...object("wheel", "createServiceWheel", undefined, wheelAt.x, wheelAt.z, 0, wheelAt.y, { mass: 18 }),
          mounted: mount(wheelAt, "hub", "mount", HUB_AT, hubWheel),
        },
        {
          ...object("fastener", "createWheelFastener", undefined, fastenerAt.x, fastenerAt.z, 0, fastenerAt.y, { mass: 0.24 }),
          mounted: mount(fastenerAt, "hub", "fastenerMount", HUB_AT, hubFastener),
        },
        {
          ...object("wrench", "createLugWrench", undefined, WRENCH_PARK.x, WRENCH_PARK.z, 0, WRENCH_PARK.y, { mass: 1.1 }),
          rotation: WRENCH_ROTATION,
        },
      ],
    );
  },
);
