import { AutoMovieArchetypeBag, AutoMovieArchetypeDressGlove, AutoMovieArchetypeStageJacket } from "@automovie/archetypes";
import type {
  AutoMovieHumanSide, IAutoMovieCompilerLocation, IAutoMovieMotionFrameTarget, IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanWardrobe as Wardrobe } from "@automovie/motions";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

const { act, person }: typeof SceneBuild = SceneBuild;
const { TOP, UP, bench, inHand, seated, siteOf, work, world } = MotionFixture;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/motions/package/fixtures/wardrobeFixtures.ts", line: 1, column: 1,
};

/** A coat laid on someone else, small wear on and off, and packs and bags hung on the body and taken down. */
export function wardrobeFixtures(): readonly MotionFixture[] {
  return [
    drape(), sock("on"), sock("off"), gloveOn(), gloveOff(), belt("on"), belt("off"), packOn(), packOff(),
    ...(["shoulder", "crossbody"] as const).flatMap((style) => [bagOn(style), bagOff(style)]),
  ];
}
const BEHIND = { x: 0, y: 0, z: -1 } as const;

/** A place on the chest's heading, metres from its joint, its two axes turned as given. */
function onChest(
  x: number, y: number, z: number, facing?: { readonly y: IAutoMovieVector3; readonly z: IAutoMovieVector3 }, entity?: string,
): IAutoMovieMotionFrameTarget {
  return {
    type: "proportional", of: { type: "link", link: "chest", ...(entity === undefined ? {} : { entity }) }, axes: "heading",
    x: { metres: x }, y: { metres: y }, z: { metres: z }, ...(facing === undefined ? {} : { facing }),
  };
}

function drape(): MotionFixture {
  const jacket = AutoMovieArchetypeStageJacket.create({
    location: LOCATION, id: "coat", mass: 0.46, width: 0.42, depth: 0.32, sleeveWidth: 0.2, sleeveLength: 0.04, length: 0.55, zipTravel: 0.15,
  });
  const pat = (side: AutoMovieHumanSide) => ({ type: "site", entity: "b", site: side === "left" ? "shoulderLeft" : "shoulderRight" }) as const;
  return work({ props: [inHand("coat", jacket, "right", "shoulderSeamRight")],
      cast: [person("b", "m1", 0, 0.45, 0, [act("stand", { hold: 9 })])],
      play: act("drapeCoatPartner", {
      partner: "b", coat: "coat", hand: "right", other: { site: "shoulderSeamLeft", freedom: { type: "fixed" } },
      raised: onChest(0, 0.62, 0, undefined, "b"), seat: onChest(0, 0.2, 0, undefined, "b"), setback: 0.12, retreat: 0.06,
      pats: { on: { left: pat("left"), right: pat("right") }, count: 2, lift: 0.05, pace: { reach: 0.4, cycle: 0.35 } },
      pace: { gather: 0.7, raise: 0.9, lower: 0.9, steady: 0.4, free: 0.4, withdraw: 0.6 },
    }),
  });
}

function sock(direction: "on" | "off"): MotionFixture {
  return seated(act("donSocksGlovesBelt", {
    item: "sock", direction, side: "left", drawn: Wardrobe.SOCK_POSTURE.left, cuffHands: 0.8,
    pace: { shift: 0.4, reach: 0.9, open: 0.4, heel: 0.6, draw: 0.6, withdraw: 0.6, lower: 0.6 },
  }));
}

/** The flat left hand before the chest, its palm down and its fingers ahead and across. */
const SHOWN = { out: 0.3, up: 0, ahead: 1, fingers: { x: -0.5, y: 0.2, z: 0.8 }, palm: { x: 0, y: -1, z: 0 } } as const;
/** The right index from above onto the back of that hand. */
const PRESS = { place: { upMetres: 0.012, fingers: { x: -0.6, y: -0.6, z: 0.5 }, palm: { x: 0, y: -0.7, z: -0.7 } }, seconds: 0.3 } as const;

function glove() {
  return AutoMovieArchetypeDressGlove.create({
    location: LOCATION, id: "glove", kind: "leather", side: "left", ...AutoMovieArchetypeDressGlove.REFERENCE.leather,
  });
}

/** The wrist of the worn glove, +Y toward the fingers and +X toward the thumb. */
const WRIST: IAutoMovieMotionFrameTarget = {
  type: "aimed", at: { type: "link", link: "leftHand" }, toward: { type: "link", link: "leftMiddleProximal" },
  roll: { type: "link", link: "leftIndexProximal" },
};

const GLOVE_ON = act("donSocksGlovesBelt", {
  item: "glove", direction: "on", side: "left", glove: "glove", shown: SHOWN, seat: WRIST, pull: 0.2, press: PRESS,
  pace: { present: 0.8, pull: 0.9, free: 0.3, withdraw: 0.6 },
});

function gloveOn(): MotionFixture {
  return work({ props: [inHand("glove", glove(), "right", "cuffPull")], play: GLOVE_ON });
}

function gloveOff(): MotionFixture {
  return work({
      props: [bench(), inHand("glove", glove(), "right", "cuffPull")], before: [GLOVE_ON],
      play: act("donSocksGlovesBelt", {
      item: "glove", direction: "off", side: "left", glove: "glove", shown: SHOWN,
      clear: onChest(-0.05, 0.25, 0.4, { y: { x: -0.6, y: 0.8, z: 0 }, z: BEHIND }),
      down: { type: "rest", on: world(-0.2, TOP, 0.5) }, pace: { present: 0.8, reach: 0.4, pull: 0.7, place: 0.8, withdraw: 0.6 },
    }),
  });
}

function belt(direction: "on" | "off"): MotionFixture {
  return work({
      play: act("donSocksGlovesBelt", {
      item: "belt", direction, hand: "right", pace: { reach: 0.6, behind: 0.6, around: 0.8, fasten: 0.5, withdraw: 0.6 },
    }),
  });
}

/** A pack of 42 by 30 by 14 centimetres with 3 kilograms in it, its straps standing 12 centimetres off the panel. */
function pack() {
  return AutoMovieArchetypeBag.create({
    location: LOCATION, id: "pack", kind: "backpack", wear: { strapClearance: 0.12 }, width: 0.3, height: 0.42, depth: 0.14, handleDiameter: 0.025, mass: 0.8, load: 3,
  }, 1);
}

const OPENINGS = { left: "leftStrapOpening", right: "rightStrapOpening" } as const;
/** The back panel upright against the upper back. */
const ON_BACK = onChest(0, 0, -0.13, { y: { x: 0, y: 0, z: 1 }, z: UP });

const PACK_ON = act("donBackpackOrBag", {
  style: "backpack", direction: "on", bag: "pack", lead: "right", openings: OPENINGS,
  swung: onChest(-0.1, 0, -0.35, { y: { x: 0, y: 0, z: 1 }, z: UP }), seat: ON_BACK, setback: 0.1, shrugDegrees: 12, leanDegrees: 4,
  pace: { swing: 1, seat: 0.6, reach: 0.5, thread: 0.6, free: 0.3, settle: 0.3, grip: 0.4, hold: 0.8, withdraw: 0.5 },
});

function packOn(): MotionFixture {
  return work({ props: [inHand("pack", pack(), "left", "handle")], play: PACK_ON });
}

function packOff(): MotionFixture {
  return work({
      props: [bench(), inHand("pack", pack(), "left", "handle")], before: [PACK_ON],
      play: act("donBackpackOrBag", {
      style: "backpack", direction: "off", bag: "pack", lead: "right", openings: OPENINGS,
      swung: onChest(0.25, 0, 0.1, { y: { x: 0, y: 0, z: 1 }, z: UP }), down: { type: "rest", on: world(0.1, TOP, 0.55) },
      pace: { reach: 0.6, thread: 0.6, grip: 0.7, swing: 0.9, place: 0.8, withdraw: 0.6 },
    }),
  });
}

/** A tote whose strap is hung on the left shoulder by the right hand. */
function tote() {
  return AutoMovieArchetypeBag.create({ location: LOCATION, id: "bag", kind: "tote", width: 0.34, height: 0.32, depth: 0.16, handleDrop: 0.18, strapDrop: 0.58, handleDiameter: 0.025, mass: 0.6, load: 1 }, 1);
}

/** The strap over the left shoulder, along the body or across it. */
function onShoulder(style: "shoulder" | "crossbody"): IAutoMovieMotionFrameTarget {
  const along = style === "shoulder" ? { x: 0, y: 0, z: 1 } : { x: -0.6, y: 0, z: 0.8 };
  return {
    type: "proportional", of: siteOf("a", "shoulderLeft"), axes: "heading", facing: { y: UP, z: along },
  };
}

type BagStyle = "shoulder" | "crossbody";

function sling(style: BagStyle): SceneBuild.Action {
  return act("donBackpackOrBag", {
    style, direction: "on", shoulder: "left", hand: "right", bag: "bag",
    over: style === "shoulder" ? onChest(0.1, 0.25, 0.3) : onChest(0, 0.6, 0.05), seat: onShoulder(style), setback: 0.06,
    pace: { raise: 1, lower: 0.7, withdraw: 0.6 },
  });
}

function bagOn(style: BagStyle): MotionFixture {
  return work({ props: [inHand("bag", tote(), "right", "strap")], play: sling(style) });
}

function bagOff(style: BagStyle): MotionFixture {
  return work({
      props: [bench(), inHand("bag", tote(), "right", "strap")], before: [sling(style)],
      play: act("donBackpackOrBag", {
      style, direction: "off", shoulder: "left", hand: "right", bag: "bag",
      over: style === "shoulder" ? onChest(0.1, 0.25, 0.3) : onChest(0, 0.6, 0.05), down: { type: "rest", on: world(-0.05, TOP, 0.55) },
      pace: { reach: 0.6, raise: 0.8, place: 1, withdraw: 0.6 },
    }),
  });
}
