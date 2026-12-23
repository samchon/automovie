import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanReaction } from "../../../templates/expression/reaction/AutoMovieMotionHumanReaction";
import { actPromises as See } from "../internal/actPromises";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

interface IStaging {
  flinch?: Omit<AutoMovieMotionHumanReaction.IFlinch, "target">;
  startle?: Omit<AutoMovieMotionHumanReaction.IStartle, "target">;
  grabbed?: Omit<AutoMovieMotionHumanReaction.ITrunk, "target">;
  shoveSpeed?: number;
  duck?: Omit<Parameters<typeof AutoMovieMotionHumanReaction.duck>[0], "depth"> & { depth: number };
  dive?: Parameters<typeof AutoMovieMotionHumanReaction.diveForCover>[0];
  knockdown?: AutoMovieMotionHumanReaction.IKnockdown;
}

/** Each reaction of one standing performer, judged by where it takes the body. */
export function reactionFeatures(stage: IStaging = {}): readonly IMotionFeatureCase[] {
  const flinch = stage.flinch ?? DEFAULT_FLINCH;
  const startle = stage.startle ?? DEFAULT_STARTLE;
  const grabbed = stage.grabbed ?? DEFAULT_GRABBED;
  return [
    ...THREATS.map((threat) => single(
      `reaction-flinch-${threat.label}`,
      () => AutoMovieMotionHumanReaction.flinch({ ...flinch, target: from(threat.at) }),
      covered(threat, flinch, flinch.intensity ?? 1),
    )),
    // Half as startled, the body goes half as far.
    ...THREATS.map((threat) => single(
      `reaction-flinch-slight-${threat.label}`,
      () => AutoMovieMotionHumanReaction.flinch({ ...flinch, intensity: 0.5, target: from(threat.at) }),
      covered(threat, flinch, 0.5),
    )),
    ...THREATS.map((threat) => single(
      `reaction-startle-${threat.label}`,
      () => AutoMovieMotionHumanReaction.startle({ ...startle, target: from(threat.at) }),
      covered(threat, startle, 1),
    )),
    ...THREATS.map((threat) => single(
      `reaction-stagger-${threat.label}`,
      () => AutoMovieMotionHumanReaction.stagger({ target: from(threat.at), speed: PUSH }),
      pushed(threat, PUSH),
    )),
    ...THREATS.map((threat) => single(
      `reaction-shoved-${threat.label}`,
      () => AutoMovieMotionHumanReaction.shoved({ speed: stage.shoveSpeed ?? DEFAULT_SHOVE_SPEED, target: from(threat.at) }),
      pushed(threat, stage.shoveSpeed ?? DEFAULT_SHOVE_SPEED),
    )),
    ...THREATS.map((threat) => single(
      `reaction-grabbed-${threat.label}`,
      () => AutoMovieMotionHumanReaction.grabbed({ ...grabbed, target: from(threat.at) }),
      [
        { type: "order", instants: ["strokeStart", "stroke", "relax"] },
        ...leaned(opposite(threat.away), grabbed.lean, grabbed.shift),
        rests("neck", "stroke", "relax"), ...returned(),
      ],
    )),
    ...GIVES.flatMap(([way, towards]) => (["left", "right"] as const).map((side) => single(
      `reaction-give-head-${way}-${side}`,
      () => AutoMovieMotionHumanReaction.give({ ...HEAD, part: "head", way, target: beside(side) }),
      headed(towards === "same" ? side : other(side)),
    ))),
    ...(["left", "right"] as const).map((side) => single(
      `reaction-slapped-${side}`,
      () => AutoMovieMotionHumanReaction.slapped({ ...HEAD, target: beside(side) }),
      headed(other(side)),
    )),
    ...(["ahead", "back"] as const).map((way) => single(
      `reaction-give-trunk-${way}`,
      () => AutoMovieMotionHumanReaction.give({ ...DEFAULT_GRABBED, part: "trunk", way: way === "ahead" ? "toward" : "away" }),
      [
        ...leaned(way === "ahead" ? AHEAD : opposite(AHEAD), DEFAULT_GRABBED.lean, DEFAULT_GRABBED.shift),
        See.tips("a", "chest", way === "ahead" ? DEFAULT_GRABBED.lean : -DEFAULT_GRABBED.lean, See.at("stroke")),
        ...returned(),
      ],
    )),
    knockdown(stage.knockdown ?? DEFAULT_KNOCKDOWN),
    duck(stage.duck ?? DEFAULT_DUCK),
    dive(stage.dive ?? DEFAULT_DIVE),
    ...(["left", "right"] as const).map(slip),
    recovery(),
    perturbed(),
    thrown(),
  ];
}

/** One reaction played by one standing performer. */
function single(
  name: string,
  play: () => IAutoMovieMotionHumanPlay,
  promises: IMotionFeatureCase["promises"],
  staged: Partial<Pick<IMotionFeatureCase, "forces">> = {},
): IMotionFeatureCase {
  return {
    name,
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    get composition() { return AutoMovieMotionHumanChain.subject("a").play({ id: "act", location: here(), ...play() }); },
    promises,
    ...staged,
  };
}

/** The body goes from the threat, the neck bends and both fists are on the cheeks at the peak. */
function covered(
  { away }: IThreat, { lean, shift, duck: neck }: AutoMovieMotionHumanReaction.IStartle, intensity: number,
): readonly IMotionFeaturePromise[] {
  return [
    { type: "order", instants: [START, "stroke", END] },
    ...leaned(away, lean * intensity, shift * intensity),
    See.bends("a", "neck", neck * intensity, See.at("stroke"), START),
    See.meets(See.socket("a", "fistLeft"), ["a", "cheekLeft"], See.at("stroke")),
    See.meets(See.socket("a", "fistRight"), ["a", "cheekRight"], See.at("stroke")),
    See.lands("a", { type: "between", from: START, to: END }),
    ...returned(),
  ];
}

/** The hips go the stated way at the peak, and the neck stands past them by the lean. */
function leaned(along: IAutoMovieVector3, lean: number, shift: number): readonly IMotionFeaturePromise[] {
  return [
    {
      type: "travel", point: See.joint("a", "hips"), from: START, to: "stroke", along,
      minimum: shift - Tolerance.FILM_SITE, maximum: shift + Tolerance.FILM_SITE,
    },
    {
      type: "past", point: See.joint("a", "neck"), of: See.joint("a", "hips"), along, as: "share",
      during: See.at("stroke"), minimum: sine(lean - Tolerance.FILM_SITE_ATTITUDE),
    },
  ];
}

/** The hips, the neck and both hands are back where they were. */
function returned(): readonly IMotionFeaturePromise[] {
  return (["hips", "neck", "leftHand", "rightHand"] as const).map((bone) => rests(bone, START, END));
}

/** A joint is where it was. */
function rests(
  bone: Extract<ReturnType<typeof See.joint>, { type: "joint" }>["bone"],
  since: IMotionFeatureCase.Instant, until: IMotionFeatureCase.Instant,
): IMotionFeaturePromise {
  return { type: "travel", point: See.joint("a", bone), from: since, to: until, maximum: Tolerance.FILM_SITE };
}

/** The body tips from the push before a foot leaves, and stands farther off once it is caught. */
function pushed({ away }: IThreat, speed: number): readonly IMotionFeaturePromise[] {
  const goes = (bone: "hips" | "neck", until: IMotionFeatureCase.Instant, minimum: number): IMotionFeaturePromise =>
    ({ type: "travel", point: See.joint("a", bone), from: START, to: until, along: away, minimum });
  return [
    { type: "order", instants: [START, "tipped", "caught", END] },
    goes("hips", "tipped", Tolerance.FILM_SITE),
    // It cannot stop sooner than a tenth of a second after the push.
    goes("hips", END, speed / 10), goes("neck", END, speed / 10),
    See.lands("a", See.at(END)),
    { type: "end", base: "standing" },
  ];
}

/** The face looks the stated degrees to one side at the peak and ahead before and after it. */
function headed(side: AutoMovieHumanSide): readonly IMotionFeaturePromise[] {
  const looks = (degrees: number, instant: IMotionFeatureCase.Instant): IMotionFeaturePromise => ({
    type: "aim", bone: "head", during: See.at(instant), maximum: Tolerance.FILM_SITE_ATTITUDE,
    // So far off that the place of the head does not count.
    at: See.world(FAR * sine(degrees), 1.6, FAR * sine(90 - Math.abs(degrees))),
  });
  return [
    { type: "order", instants: ["strokeStart", "stroke", "relax"] },
    looks(0, START), looks(side === "left" ? HEAD.yaw : -HEAD.yaw, "stroke"), looks(0, END),
    // The crown goes to the side the face turns to.
    { type: "travel", point: { type: "region", region: "crown" }, from: START, to: "stroke",
      along: side === "left" ? LEFT : opposite(LEFT), minimum: Tolerance.FILM_SITE },
    rests("hips", START, "stroke"),
  ];
}

/** A knockdown from a blow ahead: onto the seat behind the feet, then onto the back. */
function knockdown(timing: NonNullable<IStaging["knockdown"]>): IMotionFeatureCase {
  const rests = { minimum: -Tolerance.FILM_RIGID, maximum: Tolerance.FILM_SITE } as const;
  return single("reaction-knockdown", () => AutoMovieMotionHumanReaction.knockdown(timing), [
    { type: "order", instants: [START, "seated", END] },
    {
      type: "last", from: START, to: "seated",
      minimum: timing.seated - Tolerance.FILM_REFINEMENT, maximum: timing.seated + Tolerance.FILM_REFINEMENT,
    },
    { type: "height", bones: ["hips", "leftUpperLeg", "rightUpperLeg"], during: See.at("seated"), ...rests },
    {
      type: "height",
      bones: ["leftLowerLeg", "rightLowerLeg", "leftFoot", "rightFoot", "leftToes", "rightToes"],
      during: See.at("seated"), ...rests,
    },
    See.past(["a", "heelLeft"], See.joint("a", "hips"), AHEAD, See.at("seated")),
    See.past(["a", "heelRight"], See.joint("a", "hips"), AHEAD, See.at("seated")),
    { type: "height", bones: ["hips", "chest", "head"], during: See.at(END), ...rests },
    // The head lies behind the seat and the face looks up.
    {
      type: "past", point: See.joint("a", "head"), of: See.joint("a", "hips"), along: opposite(AHEAD), as: "share",
      during: See.at(END), minimum: sine(70),
    },
    See.tips("a", "chest", -70, See.at(END)),
    { type: "end", base: "lying" },
  ]);
}

/** The hips go down the stated way with the head, both palms bear on the thighs, and the body stands again. */
function duck(props: NonNullable<IStaging["duck"]>): IMotionFeatureCase {
  const low: IMotionFeatureCase.IBetween = See.during("lowest", "ascend");
  return single("reaction-duck", () => AutoMovieMotionHumanReaction.duck(props), [
    { type: "order", instants: ["descend", "lowest", "ascend"] },
    {
      type: "travel", point: See.joint("a", "hips"), from: START, to: "lowest", measure: "height",
      minimum: -props.depth - Tolerance.FILM_SITE, maximum: -props.depth + Tolerance.FILM_SITE,
    },
    See.lifts(See.joint("a", "head"), START, "lowest", -props.depth),
    See.tips("a", "chest", props.pitch, low),
    ...(["leftHand", "rightHand"] as const).map((part): IMotionFeaturePromise =>
      ({ type: "contact", part, open: true, during: low })),
    See.lands("a", { type: "between", from: START, to: END }),
    ...returned(),
    { type: "end", base: "standing" },
  ]);
}

/** The hands are down before the trunk, which ends on its front. */
function dive(props: NonNullable<IStaging["dive"]>): IMotionFeatureCase {
  return single("reaction-dive-for-cover", () => AutoMovieMotionHumanReaction.diveForCover(props), [
    { type: "order", instants: ["kneeContact", "handsDown", "prone"] },
    ...(["leftHand", "rightHand"] as const).map((part): IMotionFeaturePromise =>
      ({ type: "contact", part, open: true, during: See.at("handsDown") })),
    { type: "height", bones: ["chest"], during: See.at("handsDown"), minimum: Tolerance.FILM_SITE },
    { type: "height", bones: ["hips", "chest"], during: See.at("prone", END), maximum: Tolerance.FILM_SITE },
    See.tips("a", "chest", 90, See.at("prone", END)),
    { type: "end", base: "lying" },
  ]);
}

/** One heel slides ahead, the other foot stays and the trunk goes back over it. */
function slip(side: AutoMovieHumanSide): IMotionFeatureCase {
  const play = { side, travel: SLIP, slip: 0.3, recover: 1, lean: 15 } as const;
  return single(`reaction-slip-on-ice-${side}`, () => AutoMovieMotionHumanReaction.slipOnIce(play), [
    { type: "order", instants: ["slipped", "caught", "recovered"] },
    {
      type: "travel", point: See.joint("a", `${side}Foot`), from: START, to: "caught", along: AHEAD,
      minimum: SLIP - Tolerance.FILM_SITE, maximum: SLIP + Tolerance.FILM_SITE,
    },
    rests(`${other(side)}Foot`, START, END),
    See.tips("a", "chest", -play.lean, See.at("caught")),
    // Upright again at the end.
    {
      type: "aim", bone: "chest", at: See.world(0, 1.3, FAR), during: See.at(END), maximum: Tolerance.FILM_SITE_ATTITUDE,
    },
    { type: "end", base: "standing" },
  ]);
}

/** An impulse from ahead drives the hips back, and they are over the feet again at the end. */
function recovery(): IMotionFeatureCase {
  const quarter: IMotionFeatureCase.IShare = { type: "share", from: "disturbed", to: END, share: 0.25 };
  return single(
    "reaction-balance-recovery",
    () => AutoMovieMotionHumanReaction.balanceRecovery({ impulse: { x: 0, y: 0, z: -30 }, wait: 0.3, recover: 1.5 }),
    [
      { type: "order", instants: [START, "disturbed", END] },
      rests("hips", START, "disturbed"),
      {
        type: "travel", point: See.joint("a", "hips"), from: "disturbed", to: quarter, along: opposite(AHEAD),
        minimum: Tolerance.FILM_SITE,
      },
      ...settled(),
    ],
  );
}

/** A real impulse on the breastbone moves the body, which finds its own answer. */
function perturbed(): IMotionFeatureCase {
  return single("reaction-perturbed", () => AutoMovieMotionHumanReaction.perturb({}), [
    { type: "order", instants: [START, END] },
    {
      type: "travel", point: See.joint("a", "neck"), from: START, to: { type: "share", from: START, to: END, share: 0.25 },
      along: AHEAD, minimum: Tolerance.FILM_SITE,
    },
    ...settled(),
  ], {
    forces: [{ kind: "impulse", subject: "a", at: "sternum", time: 0, impulse: { x: 0, y: 0, z: 20 } }],
  });
}

/** A body drawn against the back of somebody who stands bent before it goes over their hip onto its back. */
function thrown(): IMotionFeatureCase {
  const promises: readonly IMotionFeaturePromise[] = [
    { type: "order", instants: [START, END] },
    See.lands("a", See.at(START)),
    See.flies("a", See.at({ type: "share", from: START, to: END, share: 0.5 })),
    // The thrown body passes the thrower and lands beyond them.
    See.past(See.joint("a", "hips"), See.root("b"), AHEAD, See.at(END), 0.3),
    { type: "height", bones: ["hips", "chest"], during: See.at(END), maximum: Tolerance.FILM_SITE },
    See.tips("a", "chest", -70, See.at(END)),
    { type: "end", base: "lying" },
    { type: "end", subject: "b", base: "standing" },
  ];
  return {
    name: "reaction-thrown",
    location: here(),
    performers: [
      { subject: "a", body: "m-average" },
      // An arm's length ahead, the back to the thrown body.
      { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 0.35 } },
    ],
    get composition() {
      return [
        AutoMovieMotionHumanChain.subject("a").play({
          id: "act", location: here(),
          ...AutoMovieMotionHumanReaction.perturb({ outcome: "thrown", partner: "b", fulcrum: "hipRight", on: "abdomen" }),
        }),
        AutoMovieMotionHumanChain.subject("b").play({
          id: "act", location: here(),
          ...AutoMovieMotionHumanEveryday.crouch({
            depth: { type: "knee", degrees: 40 }, pitch: 45, descend: 0.3, hold: 1.2, ascend: 0.6,
          }),
        }),
      ];
    },
    forces: [{ kind: "impulse", subject: "a", at: "sternum", time: 0, impulse: { x: 0, y: 0, z: 150 } }],
    promises,
  };
}

/** Both feet bear and the hips lie between the heels and the toes. */
function settled(): readonly IMotionFeaturePromise[] {
  const end = See.at(END);
  return [
    See.lands("a", end),
    See.past(See.joint("a", "hips"), ["a", "heelLeft"], AHEAD, end),
    See.past(See.joint("a", "leftToes"), See.joint("a", "hips"), AHEAD, end),
    { type: "end", base: "standing" },
  ];
}

/** A threat as the target of a reaction. */
function from(at: IAutoMovieVector3): IAutoMovieMotionTarget {
  return { kind: "point", at, frame: "world" };
}

/** A hand's place one metre to one side of the head. */
function beside(side: AutoMovieHumanSide): IAutoMovieMotionTarget {
  return from({ x: side === "left" ? 1 : -1, y: 1.6, z: 0 });
}

function other(side: AutoMovieHumanSide): AutoMovieHumanSide {
  return side === "left" ? "right" : "left";
}

function opposite({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: -x, y: -y, z: -z };
}

function sine(degrees: number): number {
  return Math.sin((degrees * Math.PI) / 180);
}

const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const LEFT: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

/** Metres to a point that every place of the body sees in one direction. */
const FAR: number = 1_000_000;

/** Where a threat stands, and the way from it. */
interface IThreat {
  readonly label: string;
  readonly at: IAutoMovieVector3;
  readonly away: IAutoMovieVector3;
}

/** Where each threat stands at head height, ahead and to the left. */
const THREATS: readonly IThreat[] = [
  { label: "ahead", at: { x: 0, y: 1.6, z: 1 }, away: { x: 0, y: 0, z: -1 } },
  { label: "side", at: { x: 1, y: 1.6, z: 0 }, away: { x: -1, y: 0, z: 0 } },
];

/** The way a head gives, and whether the face turns to the side of the target or to the other. */
const GIVES = [["toward", "same"], ["away", "other"]] as const;

const HEAD = { yaw: 24, roll: 10, rise: 0.12, hold: 0.2, recover: 0.5 } as const;

/** The centre of mass's speed away from the threat in a push, m/s. */
const PUSH: number = 1;

/** The distance the slipping heel is asked to slide, metres. */
const SLIP: number = 0.3;

const START: IMotionFeatureCase.Instant = { type: "film", bound: "start" };
const END: IMotionFeatureCase.Instant = { type: "film", bound: "end" };

const DEFAULT_STARTLE: NonNullable<IStaging["startle"]> = {
  rise: 0.2,
  recover: 0.4,
  lean: 12,
  duck: 8,
  shift: 0.06,
  left: {
    effector: { type: "hand", side: "left", surface: "fist" },
    target: { type: "site", site: "cheekLeft" },
  },
  right: {
    effector: { type: "hand", side: "right", surface: "fist" },
    target: { type: "site", site: "cheekRight" },
  },
};

/** A person throwing both fists before the face and bowing away. */
export const DEFAULT_FLINCH: NonNullable<IStaging["flinch"]> = {
  ...DEFAULT_STARTLE,
  intensity: 1,
};

const DEFAULT_GRABBED: NonNullable<IStaging["grabbed"]> = {
  lean: 14,
  shift: 0.06,
  rise: 0.25,
  hold: 0.2,
  recover: 0.35,
};

const DEFAULT_SHOVE_SPEED: number = 1.0;

const DEFAULT_DUCK: NonNullable<IStaging["duck"]> = {
  depth: 0.35,
  pitch: 18,
  descend: 0.3,
  hold: 0.4,
  ascend: 0.35,
};

const DEFAULT_DIVE: NonNullable<IStaging["dive"]> = {
  from: "standing",
  kneel: 0.4,
  stage: 0.4,
  hold: 0.6,
};

/** A fall onto the seat, then onto the back. */
export const DEFAULT_KNOCKDOWN: NonNullable<IStaging["knockdown"]> = {
  seated: 0.45,
  roll: 0.4,
  hold: 0.6,
};
