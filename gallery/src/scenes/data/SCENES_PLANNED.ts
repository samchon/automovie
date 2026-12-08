import type {
  IAutoMovieMotionHumanStepMediumWater,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const {
  act,
  at,
  mutual,
  object,
  person,
  planned,
  scene,
  sheathed,
  to,
  worn,
}: typeof SceneBuild = SceneBuild;

/** The film second the shot rings out in the square. */
const SHOT: number = 4;

/** Where the shot rings out: a window across the square, world metres. */
const REPORT: SceneBuild.PointTarget = {
  kind: "point",
  at: { x: -7, y: 3.5, z: 6 },
  frame: "world",
};

/** The film second the rabble sees the threat at the street's end. */
const THREAT: number = 1.5;

/** The threat the rabble flees: at the street's end behind them. */
const THREAT_POINT: SceneBuild.PointTarget = {
  kind: "point",
  at: { x: 0, y: 1.6, z: -6 },
  frame: "world",
};

/**
 * One of the rabble: facing the threat, they turn and run from it at their
 * own pace after their own reaction time, glancing back at it as they go.
 *
 * @param subject The performer.
 * @param body Their body.
 * @param x Starting floor point, metres.
 * @param z Starting floor point, metres.
 * @param pace Their running pace.
 * @param via The floor points they scatter through.
 * @param end Where they stop.
 * @returns The performer.
 */
function fleeing(
  subject: string,
  body: string,
  x: number,
  z: number,
  pace: "jog" | "run" | "sprint",
  via: IAutoMovieVector3[],
  end: IAutoMovieVector3,
): SceneBuild.Performer {
  return person(subject, body, x, z, 180, [
    act("stand", { hold: 1 }),
    act(
      "run",
      { to: end, via, pace },
      {
        sync: { of: "street", event: "threat", latency: "reaction" },
        over: [
          act("look", { target: THREAT_POINT, cue: "seen", duration: 0.8 }),
        ],
      },
    ),
  ]);
}

/**
 * The carriage's route up the middle of the street, its horses' alike: a
 * trot from a standstill along +Z.
 */
const CARRIAGE_ROUTE: NonNullable<IPlaygroundComposition.IObject["trajectory"]> =
  {
    at: 0,
    cruise: 2.4,
    acceleration: 1,
    deceleration: 1,
    legs: [{ kind: "straight", length: 30 }],
  };

/** The carriage's seat, which the pedestrians watch as it nears. */
const CARRIAGE: SceneBuild.PropTarget = {
  kind: "prop",
  subject: "carriage",
  point: "seat",
};

/**
 * A pedestrian: they step aside to the kerb, watch the carriage come, walk on
 * along the kerb as it passes, and close back into the street behind it.
 *
 * @param subject The performer.
 * @param body Their body.
 * @param x Starting floor point, metres.
 * @param z Starting floor point, metres.
 * @param yaw Their heading, degrees.
 * @param aside The point at the kerb, then the point they walk to along it.
 * @param end Where they close back into the street.
 * @returns The performer.
 */
function parting(
  subject: string,
  body: string,
  x: number,
  z: number,
  yaw: number,
  aside: [IAutoMovieVector3, IAutoMovieVector3],
  end: IAutoMovieVector3,
): SceneBuild.Performer {
  return person(subject, body, x, z, yaw, [
    act("walk", { to: aside[0] }),
    act("look", { target: CARRIAGE, cue: "seen", duration: 2 }),
    act("walk", { to: end, via: [aside[1]] }),
  ]);
}

/** The pool's water height above its floor, metres: chest-deep. */
const WATER: number = 1.1;

/** The pool's water a wader walks through, with a current against them. */
const WADE: IAutoMovieMotionHumanStepMediumWater = {
  type: "water",
  depth: WATER,
  current: { x: 0, y: 0, z: -0.3 },
};

/**
 * A knight's armour, each piece worn on the bone it covers from the start,
 * its `wear` socket (its origin) at the centre of that part: a closed helmet
 * midway up the head, and mail under a cuirass hung from the shoulders over
 * the chest.
 *
 * @param knight The wearer.
 * @returns The helmet, the mail shirt and the cuirass.
 */
function armoured(knight: string): IPlaygroundComposition.IObject[] {
  return [
    worn(`${knight}-helmet`, "createArmour", "closedHelmet", knight, "head", {
      x: 0,
      y: 0.11,
      z: 0.02,
    }),
    worn(`${knight}-mail`, "createArmour", "mail", knight, "chest", {
      x: 0,
      y: 0.02,
      z: 0,
    }),
    worn(`${knight}-cuirass`, "createArmour", "cuirass", knight, "chest", {
      x: 0,
      y: 0.06,
      z: 0.01,
    }),
  ];
}

/**
 * The knights' feet apart at the start, metres: the sabre bout's distance,
 * out of reach until a step closes it.
 */
const KNIGHT_GAP: number = 1.55;

/** The armoured step ser closes by before his cut, metres. */
const KNIGHT_STEP: number = 0.35;

/**
 * Turn to the report, after the performer's own drawn reaction time.
 *
 * @returns The look, synced to the square's `shot` cue.
 */
function heard(): SceneBuild.Action {
  return act(
    "look",
    { target: REPORT, cue: "signal", duration: 2 },
    { sync: { of: "square", event: "shot", latency: "reaction" } },
  );
}

/**
 * The scenes the follow-up programme (#3503) plans, each with the issues it
 * waits on: crowds and troops (#3452), film props (#3468) and
 * the motion capabilities composition alone cannot express (#3414). Each
 * becomes a composed record when its pieces land.
 */
export const SCENES_PLANNED: readonly IScene[] = [
  planned(
    {
      id: "line-volley",
      title: "Line volley, elite against militia",
      summary:
        "A battalion marches in step to the drum, halts, makes ready, presents and fires: tight for the elite, ragged for the militia, five misfires chosen by the seed.",
      setting: "troops",
      needs: [3457, 3458, 3461, 3462, 3465, 3483, 3488, 3478, 3479, 3480],
    },
    {
      cast: "120 soldiers, an officer and a drummer; muskets",
      pieces:
        "ensemble, line formation, drum cadence, command track with drawn latency, make ready, present, fire",
    },
  ),
  planned(
    {
      id: "column-to-square",
      title: "Column deploys, square forms",
      summary:
        "A column deploys into line, the farther companies stepping off first; then it forms a square against cavalry with the front rank kneeling.",
      setting: "troops",
      needs: [3459, 3465],
    },
    {
      cast: "a battalion",
      pieces:
        "manoeuvres deploy and square, a kneeling front rank, presenting outward",
    },
  ),
  scene(
    {
      id: "mob",
      title: "A mob running ragged",
      summary:
        "A rabble scatters from a threat through a street, each at their own speed and start, glancing back.",
      setting: "troops",
      roles: {
        ari: "rioter",
        bo: "rioter",
        cy: "rioter",
        di: "rioter",
        ed: "rioter",
        flo: "rioter",
      },
      needs: [],
      view: "top",
    },
    "mob",
    [
      fleeing("ari", "m1", -1.2, -1, "sprint", [to(-2.6, 3), to(-3, 6)], to(-3.2, 10)),
      fleeing("bo", "f1", 0, -1.4, "run", [to(0.8, 3.4), to(0.4, 6.5)], to(1.2, 9.6)),
      fleeing("cy", "m2", 1.1, -0.8, "jog", [to(2.4, 2.6), to(2.8, 5.4)], to(3.2, 8.4)),
      fleeing("di", "f2", -0.4, -0.2, "run", [to(-1.4, 3.8), to(-0.6, 7)], to(-1.6, 10.4)),
      fleeing("ed", "m1", 0.6, 0.4, "sprint", [to(1.6, 4.4), to(1.4, 7.6)], to(2.4, 11)),
      fleeing("flo", "f1", -1.8, 0.2, "jog", [to(-3, 3.2), to(-3.4, 5.8)], to(-2.8, 8.6)),
    ],
    [],
    [],
    [],
    { street: [{ name: "threat", seconds: THREAT }] },
  ),
  scene(
    {
      id: "street-carriage",
      title: "Street parting around a carriage",
      summary:
        "Two flows of pedestrians, many in twos and threes, part around a horse-drawn carriage and close behind it, turning their heads as it nears.",
      setting: "street",
      roles: {
        ann: "pedestrian",
        bea: "pedestrian",
        col: "pedestrian",
        dan: "pedestrian",
        eva: "pedestrian",
        fin: "pedestrian",
        gil: "pedestrian",
      },
      needs: [],
      view: "top",
    },
    "street-carriage",
    [
      // The flow walking toward the carriage: a pair and a walker alone.
      parting("ann", "f1", 0.3, 8, 180, [to(2.3, 3), to(2.3, -1.5)], to(0.4, -5)),
      parting("bea", "m1", 0.9, 8.3, 180, [to(2.9, 3.2), to(2.9, -1.3)], to(1, -4.8)),
      parting("col", "m2", -0.2, 10, 180, [to(-2.3, 4.4), to(-2.3, -0.6)], to(-0.3, -4)),
      // The flow walking ahead of it: a three and a walker alone.
      parting("dan", "f2", -0.6, -6, 0, [to(-2.4, -1.4), to(-2.4, 5)], to(-0.6, 8.5)),
      parting("eva", "f1", -1.2, -6.3, 0, [to(-3, -1.6), to(-3, 4.8)], to(-1.2, 8.2)),
      parting("fin", "m1", 0, -6.4, 0, [to(-1.8, -1.6), to(-1.8, 4.6)], to(0, 8)),
      parting("gil", "m2", 0.8, -4.6, 0, [to(2.4, -0.4), to(2.4, 5.4)], to(0.8, 8.6)),
    ],
    [
      { ...object("carriage", "createCarriage", undefined, 0, -16), trajectory: CARRIAGE_ROUTE },
      { ...object("near-horse", "createHorse", undefined, 0.6, -12.6), trajectory: CARRIAGE_ROUTE },
      { ...object("off-horse", "createHorse", undefined, -0.6, -12.6), trajectory: CARRIAGE_ROUTE },
    ],
  ),
  scene(
    {
      id: "shot-in-square",
      title: "A shot in a square",
      summary:
        "A shot rings out in a crowded square and every member turns to it after their own reaction time.",
      setting: "street",
      roles: {
        ada: "passer-by",
        ben: "passer-by",
        cal: "passer-by",
        dee: "passer-by",
        eli: "passer-by",
        fay: "passer-by",
        gus: "passer-by",
        hal: "passer-by",
      },
      needs: [],
      view: "top",
    },
    "shot-in-square",
    [
      person("ada", "f1", -2, -1, 0, [
        act("walk", { to: to(-2, 1.4) }),
        act("stand", { hold: 0.5 }),
        heard(),
      ]),
      person("ben", "m1", 0.4, -0.6, 300, [act("stand", { hold: 1 }), heard()]),
      person("cal", "m2", -0.5, 0.4, 120, [act("stand", { hold: 1 }), heard()]),
      person("dee", "f2", 1.6, 1.4, 200, [
        act("checkWatch"),
        act("stand", { hold: 0.5 }),
        heard(),
      ]),
      person("eli", "m1", 2.6, -1.8, 0, [
        act("walk", { to: to(2.6, 0.6), pace: "slow" }),
        heard(),
      ]),
      person("fay", "f1", -1.2, 2.6, 160, [act("stand", { hold: 1 }), heard()]),
      person("gus", "m2", 1.2, -2.4, 30, [act("stand", { hold: 1 }), heard()]),
      person("hal", "f2", -2.8, -2.6, 70, [
        act("walk", { to: to(-0.8, -2.2), pace: "slow" }),
        heard(),
      ]),
    ],
    [],
    [],
    [],
    { square: [{ name: "shot", seconds: SHOT }] },
  ),
  planned(
    {
      id: "mounted-archery",
      title: "Mounted archery",
      summary:
        "A rider at a canter takes an arrow from the quiver, nocks, draws and looses; the arrow flies and strikes a target.",
      setting: "ride",
      needs: [3476, 3478, 3479, 3480, 3481, 3485, 3487, 3491, 3493, 3494],
    },
    {
      cast: "a rider; a horse, a horse bow, a quiver, arrows, a target",
      pieces: "nock, draw and loose over the ride, the arrow's flight and hit",
    },
  ),
  planned(
    {
      id: "cannon-crew",
      title: "Cannon crew",
      summary:
        "A crew sponges, loads, rams, primes, points and fires a field gun; the carriage recoils and the ball bounces through a column.",
      setting: "troops",
      needs: [3475, 3476, 3478, 3479, 3480, 3482, 3484, 3489, 3495, 3430],
    },
    {
      cast: "a gun crew; a field gun, its tools, round shot, a limber and horses",
      pieces:
        "sponge, load, ram, prime, point and fire as rows of a mutual join synchronised by cues; recoil on the carriage's track",
    },
  ),
  planned(
    {
      id: "saloon-gunfight",
      title: "Saloon gunfight",
      summary:
        "A gunman draws a revolver, cocks and fires; the man at the bar is hit and falls, and a stray shot breaks a bottle.",
      setting: "combat",
      needs: [3476, 3479, 3480, 3483, 3488, 3499],
    },
    {
      cast: "a gunman and a man at the bar; a revolver, a bottle",
      pieces:
        "cocking the hammer, a shot that launches, a knockdown from the hit, a bottle breaking into fragments",
    },
  ),
  planned(
    {
      id: "siege",
      title: "Siege",
      summary:
        "A trebuchet looses a stone against a wall that breaks; on the wall, crossbowmen span with stirrup and cranequin and shoot.",
      setting: "troops",
      needs: [3475, 3476, 3481, 3486, 3487, 3499],
    },
    {
      cast: "a trebuchet crew and crossbowmen; a trebuchet, crossbows, a wall",
      pieces:
        "the arm's own track, spanning and shooting as rows, a wall breaking",
    },
  ),
  planned(
    {
      id: "chariot",
      title: "Chariot archer",
      summary:
        "A charioteer drives two horses while an archer beside him draws and looses in the chariot's moving frame.",
      setting: "ride",
      needs: [3477, 3487, 3491, 3495],
    },
    {
      cast: "a driver and an archer; a chariot and two horses",
      pieces:
        "an assembly towed by a harness, a draw and loose aimed in the support's frame",
    },
  ),
  planned(
    {
      id: "rowing",
      title: "Rowing on a swell",
      summary: "Two rowers pull a rowboat over a seeded swell.",
      setting: "ride",
      needs: [3497],
    },
    {
      cast: "two rowers; a rowboat",
      pieces: "rowing on a boat that rides a seeded swell",
    },
  ),
  planned(
    {
      id: "throwing-weapons",
      title: "Throwing weapons",
      summary:
        "A javelin, a spear, a knife, a grenade, a stone and a sling, each thrown and flying to its mark.",
      setting: "combat",
      needs: [3478, 3479, 3482, 3490],
    },
    {
      cast: "four throwers; a javelin, a spear, a knife, a grenade, a stone, a sling",
      pieces: "throws that launch a prop, and its flight",
    },
  ),
  planned(
    {
      id: "breakaway",
      title: "Breakaway props",
      summary:
        "A chair broken over a back, a window shattered, a door kicked in.",
      setting: "combat",
      needs: [3480, 3499],
    },
    {
      cast: "three people; a chair, a window, a door",
      pieces: "fracture sets and fragments launched at a hit",
    },
  ),
  scene(
    {
      id: "knights",
      title: "Knights",
      summary:
        "Two knights in helmets, cuirasses and mail fight with longswords.",
      setting: "combat",
      roles: { ser: "knight", tor: "knight" },
      needs: [],
      view: "side",
    },
    "knights",
    [
      person("ser", "m2", 0, 0, 0, [
        act("pickUp", {
          prop: "swordS",
          handle: "grip",
          use: SceneBuild.BLADE_USE,
        }),
        act("enGarde", { blade: "swordS", duration: 1 }),
        // The knights stand out of distance; ser closes in armour before the
        // cut, as the sabre bout's fencer steps in before his.
        act("stageBladeFootwork", {
          style: "armoured",
          direction: "forward",
          distance: KNIGHT_STEP,
        }),
        act(
          "strikeCut",
          {
            blade: "swordS",
            target: at("tor", "crown"),
            outcome: "parried",
            advance: "step",
          },
          { anchor: "kn-head" },
        ),
        act("enGarde", { blade: "swordS", duration: 0.6 }),
        act(
          "parry",
          { blade: "swordS", line: "highOutside" },
          { anchor: "kn-close" },
        ),
        act(
          "riposte",
          { blade: "swordS", target: at("tor", "chestRight") },
          { anchor: "kn-touch" },
        ),
        act("enGarde", { blade: "swordS", duration: 1.5 }),
      ]),
      person("tor", "m1", 0, KNIGHT_GAP, 180, [
        act("pickUp", {
          prop: "swordT",
          handle: "grip",
          use: SceneBuild.BLADE_USE,
        }),
        act("enGarde", { blade: "swordT", duration: 1 }),
        act(
          "parry",
          { blade: "swordT", against: "kn-head" },
          { sync: { of: "kn-head", align: "stroke" } },
        ),
        act(
          "lunge",
          {
            blade: "swordT",
            target: at("ser", "chestRight"),
            outcome: "parried",
          },
          { sync: { of: "kn-close", event: "stroke", align: "stroke" } },
        ),
        act(
          "flinch",
          { target: at("ser", "palmRight"), intensity: 0.6 },
          { sync: { of: "kn-touch" } },
        ),
        act("enGarde", { blade: "swordT", duration: 1.5 }),
      ]),
    ],
    [
      sheathed("swordS", "longsword", "ser", "left"),
      sheathed("swordT", "longsword", "tor", "left"),
      ...armoured("ser"),
      ...armoured("tor"),
    ],
  ),
  planned(
    {
      id: "dinner",
      title: "Dinner",
      summary: "Four diners at a lit table pass dishes, eat and drink.",
      setting: "everyday",
      needs: [3501],
    },
    {
      cast: "four diners; tableware, food, lights",
      pieces: "tableware, food and lights as kinds",
    },
  ),
  planned(
    {
      id: "dog-and-ox",
      title: "Dog walker and ox cart",
      summary:
        "A walker with a dog on a lead, and an ox drawing a cart behind its driver.",
      setting: "ride",
      needs: [3495, 3496],
    },
    {
      cast: "a walker, a driver; a dog, an ox, a cart",
      pieces: "quadrupeds on the horse's rig, a drawn cart",
    },
  ),
  planned(
    {
      id: "van-and-pickup",
      title: "Van and pickup",
      summary:
        "Three people load a van through its rear doors and a pickup over its tailgate, and open the bonnet.",
      setting: "ride",
      needs: [3498],
    },
    {
      cast: "three people; a van, a pickup",
      pieces: "rear doors, a boot, a bonnet, windows",
    },
  ),
  planned(
    {
      id: "shove-and-topple",
      title: "A shove that topples",
      summary:
        "A shove that sends a man stepping or falling by its impulse, a slip on ice, and standing passengers in a braking bus.",
      setting: "everyday",
      needs: [3429, 3430, 3431],
    },
    {
      cast: "three people; a bus",
      pieces:
        "forces and impulses, one perturbation law with sway, steps and fall, a braking support, a slip",
    },
  ),
  scene(
    {
      id: "swimming",
      title: "Swimming in water",
      summary:
        "Two swimmers wade out against the current into chest-deep water and swim breaststroke, and a third treads water and floats.",
      setting: "sport",
      roles: { ula: "swimmer", vic: "swimmer", wes: "swimmer" },
      needs: [],
    },
    "swimming",
    [
      person("ula", "f1", -1, -4, 0, [
        act("mediumWalk", { to: to(-1, -1), medium: [WADE] }),
        act("breaststroke", { count: 4, water: WATER }),
        act("floating", { cycles: 2, water: WATER }),
      ]),
      person("vic", "m1", 0.6, 0, 0, [
        act("treadWater", { cycles: 2, water: WATER }),
        act("floating", { cycles: 3, water: WATER }),
        act("treadWater", { cycles: 1, water: WATER }),
      ]),
      person("wes", "m2", 2.2, -4.5, 0, [
        act("mediumWalk", { to: to(2.2, -1.5), medium: [WADE] }),
        act("breaststroke", { count: 5, water: WATER }),
      ]),
    ],
    [
      object("water", "createPoolWater", undefined, 0.6, 1, 0, WATER, {
        width: 6,
        length: 14,
      }),
    ],
  ),
  planned(
    {
      id: "heavy-push",
      title: "Pushing a heavy cart",
      summary:
        "Two people push a loaded cart, drag a crate and open a heavy door, each moved by the force applied.",
      setting: "work",
      needs: [3433],
    },
    {
      cast: "two people; a cart, a crate, a heavy door",
      pieces: "props with mass and friction moved by the hands' force",
    },
  ),
  planned(
    {
      id: "diving",
      title: "Diving and twisting",
      summary:
        "A twisting salto, a platform dive and a tour en l'air, the turns following from the shape in flight.",
      setting: "sport",
      needs: [3422, 3423, 3424, 3426, 3427, 3428],
    },
    {
      cast: "two divers",
      pieces:
        "whole-body momentum and rotation, airborne rotation from conserved angular momentum",
    },
  ),
  planned(
    {
      id: "parkour",
      title: "Parkour",
      summary:
        "Two runners vault a wall, scramble up a ledge, get up from the floor and climb.",
      setting: "sport",
      needs: [3425, 3435, 3436],
    },
    {
      cast: "two runners; a wall, a bar",
      pieces:
        "loaded contacts on any region, a support-sequence planner, vault, scramble, get-up and climb as rows",
    },
  ),
  scene(
    {
      id: "lifts-and-carries",
      title: "Lifts and carries",
      summary:
        "A dance lift, a fireman's carry lifted in, a hand to help someone up, a support walk.",
      setting: "partner",
      roles: {
        ama: "dancer",
        ben: "dancer",
        cid: "firefighter",
        dot: "casualty",
        eve: "helper",
        fox: "fallen walker",
        gia: "helper",
        hux: "helper",
        ivo: "injured walker",
      },
      needs: [],
    },
    "lifts-and-carries",
    [
      person("ama", "f1", -4.5, 0.55, 180, [act("stand", { hold: 0.5 })]),
      person("ben", "m2", -4.5, 0, 0, [act("stand", { hold: 0.5 })]),
      person("cid", "m2", -1.5, 0, 0, [act("stand", { hold: 0.5 })]),
      person("dot", "f2", -1.5, 0.55, 180, [act("stand", { hold: 0.5 })]),
      person("eve", "f1", 1.5, -0.2, 0, [act("stand", { hold: 0.5 })]),
      person("fox", "m1", 1.5, 0.6, 0, [act("lieDown")]),
      // The helper's right ribs meet the walker's left, the second helper's
      // left ribs his right: facing +Z, the helper stands on his +X side.
      person("gia", "f2", 5, 0, 0, [act("stand", { hold: 0.5 })]),
      person("hux", "m1", 4, 0, 0, [act("stand", { hold: 0.5 })]),
      person("ivo", "m2", 4.5, 0, 0, [act("stand", { hold: 0.5 })]),
    ],
    [],
    [
      mutual(
        "carry",
        { bearer: "ben", borne: "ama" },
        { carry: "waistLift", hold: 4, lift: 1, setDown: 1 },
      ),
      mutual(
        "carry",
        { bearer: "cid", borne: "dot" },
        { carry: "overShoulder", hold: 5, lift: 1.5 },
      ),
      mutual("helpUp", { helper: "eve", helped: "fox" }),
      mutual(
        "supportWalk",
        { helper: "gia", second: "hux", helped: "ivo" },
        { duration: 4 },
      ),
    ],
  ),
  planned(
    {
      id: "grappling",
      title: "Grappling",
      summary:
        "A judo throw carried through by force exchange, a takedown and a tug of war.",
      setting: "partner",
      needs: [3439, 3440, 3451],
    },
    {
      cast: "pairs; a rope",
      pieces:
        "force exchange through grips: off-balancing, resisting and throwing",
    },
  ),
  planned(
    {
      id: "fingers",
      title: "Fingers at work",
      summary:
        "Touch typing, a piano, a guitar fretted and strummed, writing with a pen, thumb texting, and turning an object in the hand.",
      setting: "work",
      needs: [3442, 3443, 3444, 3445, 3446, 3447],
    },
    {
      cast: "four people; a keyboard, a piano, a guitar, a pen, a phone",
      pieces:
        "finger ranges, fingertip surfaces, digit goals, keyed contact sequences, in-hand regrasp",
    },
  ),
  planned(
    {
      id: "cloth-and-rope",
      title: "Cloth and rope",
      summary:
        "A towel folded, a flag waved, a sheet shaken out, a rope pulled and a shoelace tied.",
      setting: "work",
      needs: [3448, 3449, 3450, 3451, 3504],
    },
    {
      cast: "four people; a towel, a flag, a sheet, a rope",
      pieces:
        "soft props in the performance, gripped and loaded by the hands, cords with bending and self-contact",
    },
  ),
];
