import { type AutoMovieArchetypeContact, AutoMovieArchetypeLocalFrame, AutoMovieArchetypePart } from "@automovie/archetypes";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieBodySide,
  IAutoMoviePartAxis,
  IAutoMoviePartLeaf,
  IAutoMoviePartModel,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { OPEN_PLACE } from "../../../internal/statement/OPEN_PLACE";
import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { beat } from "../../../internal/whole-body/beat";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { outOf } from "../../../internal/whole-body/outOf";
import { AXES } from "./AXES";
import { bodySeen } from "./bodySeen";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { companyCase } from "./companyCase";
import { goesWay } from "./goesWay";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { propAct } from "./propAct";
import { setCase } from "./setCase";
import { softMatter } from "./softMatter";

/**
 * A fall under an open canopy: a dome that goes with the person, eight lines from its rim to the
 * shoulders, and a landing on both feet.
 *
 * All sizes and seconds are chosen. The speed is the one at which the air bears a person of 75 kg
 * under a canopy of this size.
 */
export function canopyCases(): readonly IStagedCase[] {
  return [lands()];
}

/** The hips go down evenly, the knees take the speed at the ground, and the canopy sinks after. */
function lands(): IStagedCase {
  const [from, to] = [STAGE_START, at("goes/land")];
  return companyCase("canopy-landing", {
    seconds: FALLS + GIVES + RISES + 0.5, persons: [], things: (person) => [falls(person), inHand.loose(canopy())],
    does: () => [
      goesWay("a", held(onPart("a"), STAGE_START), [{ at: 0, place: ORIGIN }, { at: FALLS, place: { x: 0, y: -HIGH, z: 0 } }]),
      AutoMovieMotionPassage.course({
        id: "goes", location: here(), from: STAGE_START, balanced: [{ bodies: ["a"], from: "stood", to: null }],
        beats: [
          beat("nears", FALLS - 0.4), beat("land", 0.4),
          beat("absorbed", GIVES, { sets: "land", root: below(setCase.hipsAt(limbs.legs({ y: -0.42, z: -0.25 }))), named: [below(setCase.chestAt(limbs.legs({ z: 0.03 })))] }),
          beat("stood", RISES, { root: below(setCase.hipsAt({})) }),
        ],
        contacts: SIDES.map((side) => ({ a: shifted(GROUND_TOP, { x: limbs.stance(0.5 * outOf(side)) }), b: onPart("a", `${side}Sole`), from: "land", to: null, sets: "nears" })),
      }),
      // It goes with the middle of the shoulders and stays level.
      propAct.joins("canopy bears", STAGE_START, { a: onPart("canopy", "harness"), b: { type: "between", members: SIDES.map((side) => ({ frame: onPart("a", `${side}ShoulderTop`), weight: 1 })) }, hold: propAct.ANYHOW }, null),
      propAct.joins("canopy is level", STAGE_START, { a: onPart("canopy", "harness"), b: { type: "world" }, hold: { ...propAct.SQUARE, ...OPEN_PLACE } }, null),
      AutoMovieMotionPosture.play({ id: "canopy sinks", location: here(), from: to, body: "canopy", pace: { type: "eased" }, keys: [{ when: 0, values: [{ of: "sinks", value: 0 }] }, { when: GIVES + RISES, values: [{ of: "sinks", value: SINKS }] }] }),
      ...SIDES.flatMap((side) => [
        ...propAct.steadies(`${side} hand goes to a line`, side, STAGE_START, { a: onPart("canopy", `${side}0 held`), b: onPart("a", `${side}Palm`), hold: propAct.ANYHOW }, 0.7, at("goes/land")),
        propAct.shapes(`${side} closes`, at(STAGE_START.id, 0.6), side, FINGERS.gripped, 0.2, at("goes/land")),
      ]),
      bodySeen.past(onPart("canopy", "middle"), "crown", AXES.up, [from, to], { least: ABOVE - 1.5 }),
      bodySeen.moved(onPart("a"), STAGE_START.id, { type: "between", from, to, share: 0.5 }, { least: HIGH / 2 - 0.2, most: HIGH / 2 + 0.2 }, AXES.down),
    ],
  });
}

/** Metres per second of the fall, seconds of it, of the giving knees and of standing up, and metres of the way down. */
const [SPEED, FALLS, GIVES, RISES] = [4, 2, 0.25, 0.9] as const;
const HIGH: number = SPEED * FALLS;

/** Metres over the middle of the canopy from rim to rim, of the ball that it lies round, from the shoulders to its middle, and by which it sinks at last. */
const [WIDE, ROUND, ABOVE, SINKS] = [9, 5, 8, 1.5] as const;

/** Degrees of the ball from the middle of the canopy to its rim, and from one seam to the next. */
const [SPREAD, GORE] = [(WIDE / 2 / ROUND) * (180 / Math.PI), 22.5] as const;

/** Metres from the middle between the shoulders to each one. */
const SHOULDER: number = 0.17;

/** Degrees from the left to straight ahead at which the lines are fast to the rim on the left. The right ones mirror them. */
const LINES = SIDES.flatMap((side) => [67.5, 22.5, -22.5, -67.5].map((ahead, index): ILine => ({ id: `${side}${index}`, side, ahead })));

interface ILine {
  readonly id: string;
  readonly side: AutoMovieBodySide;
  readonly ahead: number;
}

/** Somebody who falls already, so far over the ground. */
function falls(person: IStagedCase.PersonName): IPlacedModel {
  const { body, ...model } = placePerson({ id: "a", person, at: { x: 0, y: HIGH, z: 0 } });
  return { ...model, body: { ...body, ...(body.start === undefined ? {} : { start: { ...body.start, velocity: { linear: { x: 0, y: -SPEED, z: 0 } } } }) } };
}

/** The same place of the body at the ground. */
function below(placing: IAutoMovieMotionPlacing): IAutoMovieMotionPlacing {
  return { ...placing, in: shifted(placing.in, { y: -HIGH }) };
}

/** The dome over the middle of the shoulders, and its lines, which hang through as soon as it sinks. A hand holds one low on it. */
function canopy(): IAutoMoviePartModel {
  const { radius } = softMatter.CORDS.canopyLine;
  const [middle, look] = [ABOVE - ROUND, { color: "#d9603b", roughness: 0.8 }] as const;
  const lines = LINES.map((line) => {
    const [low, rim]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [{ x: SHOULDER * outOf(line.side), y: 0, z: 0 }, onRim(line)];
    const up: IAutoMovieVector3 = { x: rim.x - low.x, y: rim.y + middle, z: rim.z };
    return { ...line, low, rim, up, length: AutoMovieGeometryMath.hypot(up.x, up.y, up.z) };
  });
  const xyz = ({ x, y, z }: IAutoMovieVector3): AutoMovieArchetypeLocalFrame.Point => [x, y, z];
  const at = (point: IAutoMovieVector3): AutoMovieArchetypeContact.Site["frame"] =>
    AutoMovieArchetypeLocalFrame.turns(xyz(point), []);
  const site = (frame: AutoMovieArchetypeContact.Site["frame"]): AutoMovieArchetypeContact.Site => ({
    frame,
    surface: { type: "point" },
  });
  const rootPorts: Record<string, IAutoMoviePartPort> = {
    sink: { frame: AutoMovieArchetypeLocalFrame.facing([0, middle, 0], xyz(AXES.down), xyz(AXES.ahead)), accepts: "support" },
    ...Object.fromEntries(lines.map(({ id, low }) => [
      `line-${id}-low`,
      { frame: at(low), accepts: "both" as const },
    ])),
  };
  const rootSites: Record<string, AutoMovieArchetypeContact.Site> = {
    harness: site(at({ x: 0, y: 0, z: 0 })),
    ...Object.fromEntries(lines.map(({ id, low, up }) => [
      `${id} held`,
      site(at({ x: low.x + 0.05 * up.x, y: 0.05 * up.y, z: 0.05 * up.z })),
    ])),
  };
  const domePorts: Record<string, IAutoMoviePartPort> = {
    sink: { frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], xyz(AXES.down), xyz(AXES.ahead)), accepts: "base" },
    ...Object.fromEntries(lines.map(({ id, rim }) => [
      `line-${id}-rim`,
      { frame: at(rim), accepts: "both" as const },
    ])),
  };
  const domeSites: Record<string, AutoMovieArchetypeContact.Site> = {
    middle: site(at({ x: 0, y: ROUND, z: 0 })),
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    root: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(rootPorts, rootSites)),
    dome: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "dome", radii: { x: ROUND, y: ROUND, z: ROUND }, wall: 0.002, latitude: { from: 90 - SPREAD, to: 90 }, latitudes: 4, longitudes: 360 / GORE },
        color: look.color,
        roughness: look.roughness,
        weight: { type: "drawing" },
      } as IAutoMoviePartLeaf["element"],
      ports: domePorts,
      sites: domeSites,
    })),
  };
  const joins: Record<string, IAutoMoviePartAxis> = {
    sinks: AutoMovieArchetypePart.slide(
      AutoMovieArchetypePart.ref("root", "sink"),
      AutoMovieArchetypePart.ref("dome", "sink"),
      [0, SINKS],
    ),
  };
  const linesMap = Object.fromEntries(lines.map(({ id, length }) => [
    id,
    {
      color: "#e8e4da",
      roughness: 0.8,
      radius,
      length,
      from: { at: AutoMovieArchetypePart.ref("root", `line-${id}-low`) },
      to: { at: AutoMovieArchetypePart.ref("dome", `line-${id}-rim`) },
    },
  ]));
  return AutoMovieArchetypePart.model("canopy", AutoMovieArchetypePart.use(AutoMovieArchetypePart.assemble({
    base: "root",
    uses,
    joins,
    controls: { sinks: { joint: "sinks" } },
    sites: {
      harness: AutoMovieArchetypePart.ref("root", "harness"),
      middle: AutoMovieArchetypePart.ref("dome", "middle"),
      ...Object.fromEntries(lines.map(({ id }) => [
        `${id} held`,
        AutoMovieArchetypePart.ref("root", `${id} held`),
      ])),
    },
    lines: linesMap,
  })), here());
}

/** Where a line is fast, metres from the middle of the ball. */
function onRim({ side, ahead }: ILine): IAutoMovieVector3 {
  const [spread, turned] = [(SPREAD * Math.PI) / 180, (ahead * Math.PI) / 180];
  const out: number = ROUND * AutoMovieGeometryMath.sin(spread);
  return { x: outOf(side) * out * AutoMovieGeometryMath.cos(turned), y: ROUND * AutoMovieGeometryMath.cos(spread), z: out * AutoMovieGeometryMath.sin(turned) };
}
