import { AutoMovieArchetypeAircraft, AutoMovieArchetypeHelicopter, AutoMovieArchetypeSpacecraft } from "@automovie/archetypes";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMoviePart } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { sum } from "../../../internal/statement/sum";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { AutoMovieMotionTravel } from "../../../primitives/passage/AutoMovieMotionTravel";
import { AIRCRAFT_FORM, HELICOPTER_FORM } from "./AIRFRAMES";
import type { IStagedCase } from "./IStagedCase";
import { beastCase } from "./beastCase";
import { bodySeen } from "./bodySeen";
import { levelOf } from "./levelOf";
import { movedCase } from "./movedCase";
import { partModel } from "./partModel";
import { placeBeast } from "./placeBeast";
import { thingMoves } from "./thingMoves";
import { ORIGIN } from "../../../internal/statement/ORIGIN";

/**
 * Birds, insects, aircraft and spacecraft fly.
 *
 * The way is declared, as in animation: no lift and no thrust is computed. Bank and pitch follow
 * from the way, and wings, rotors and propellers are timed to it. Ways of animals are shares of
 * their own length, and those of machines are metres. All of them are chosen.
 */
export function airCases(arcs: Readonly<Record<keyof typeof CRAFTS, IArc>> = ARCS): readonly IStagedCase[] {
  return [
    ...Object.entries(WINGED).map(([name, { kind, beats, ...move }]) => winged(`air-${name}`, kind, move, beats)),
    ...Object.entries(CRAFT).map(([name, { craft, marks, ...move }]) => {
      const make = CRAFTS[craft];
      if (marks !== "circle") return movedCase(`air-${name}`, [{ make, marks, ...move }]);
      let arc: IMove["marks"] | undefined;
      return movedCase(`air-${name}`, [{
        make, ...move,
        get marks() {
          arc ??= circled(arcs[craft]);
          return arc;
        },
      }]);
    }),
    flock("air-flock"),
  ];
}

type IMove = Omit<thingMoves.IMove, "thing">;
type Winged = IMove & { readonly kind: placeBeast.Kind };

/** An animal whose way is counted in its own lengths. */
function winged(name: string, kind: placeBeast.Kind, move: IMove, beats: IMove["beats"]): IStagedCase {
  return beastCase(name, {
    beasts: () => ({ flyer: placeBeast(kind) }),
    does: ({ flyer: { animal, size } }) => ({
      seconds: (move.lasts ?? move.marks.at(-1)!.at) + 0.2,
      statements: thingMoves({ thing: animal, ...move, ...(beats === undefined ? {} : { beats }), marks: move.marks.map((mark) => scaled(mark, size)) }),
    }),
  });
}

function scaled({ x = 0, y = 0, z = 0, ...mark }: thingMoves.IMark, size: number): thingMoves.IMark {
  return { ...mark, x: x * size, y: y * size, z: z * size };
}

/**
 * One bird leads, and the others follow it as a wedge: each does what the leader did a little
 * earlier, at its own place beside it and with a beat of its own.
 */
function flock(name: string): IStagedCase {
  const row = [
    { id: "bird0", rank: 0, aside: ORIGIN },
    { id: "bird1", rank: 1, aside: { x: -0.8, y: 0, z: -0.7 } },
    { id: "bird2", rank: 1, aside: { x: 0.8, y: 0, z: -0.7 } },
    { id: "bird3", rank: 2, aside: { x: -1.6, y: 0, z: -1.4 } },
    { id: "bird4", rank: 2, aside: { x: 1.6, y: 0, z: -1.4 } },
  ] as const;
  return beastCase<string>(name, {
    beasts: () => Object.fromEntries(row.map(({ id, aside }) => [id, placeBeast("bird", { id, at: aside })])),
    does: (birds) => {
      const { animal: leader, size } = birds[row[0].id]!;
      const lengths = (factor: number) => sum({ value: size, factor });
      const finish = { x: lengths(8), y: lengths(7), z: lengths(36) };
      const way = [{ at: 0 }, { at: 1, y: lengths(3), z: lengths(6) }, { at: 3, x: lengths(3), y: lengths(7), z: lengths(22) }, { at: 5, ...finish }] as const;
      const [first, ...others] = row.slice(1).map(({ id, rank, aside }): AutoMovieMotionTravel.IMember => ({
        frame: levelOf(birds[id]!.animal), later: sum({ value: 0.1, factor: rank }), aside,
      }));
      return {
        seconds: 5.2,
        statements: [
          ...row.flatMap(({ id }, index) => {
            const frame = levelOf(birds[id]!.animal);
            const period = sum(0.24, { value: 0.01, factor: index });
            const flight = AutoMovieMotionTravel.go({
              id: `${id} goes`, location: here(), from: STAGE_START, body: id, frame, lasts: 5,
              faces: index === 0 ? "along" : "keyed", marks: index === 0 ? way : null,
              beats: [{
                joints: Object.entries(FLAP).map(([of, size]) => ({ of, size })),
                period, ramp: sum({ value: period, factor: 0.5 }), ahead: sum({ value: 0.37, factor: index }),
              }],
            });
            return index === 0
              ? [flight, bodySeen.apart(frame, shifted(held(frame, STAGE_START), finish), at(STAGE_START.id, 5), { most: 0.05 })]
              : [flight];
          }),
          AutoMovieMotionTravel.follow({ id: "flock follows", location: here(), from: STAGE_START, leader: levelOf(leader), members: [first!, ...others], lasts: null }),
        ],
      };
    },
  });
}
/** Both wings go up and down together, and the hand of the wing trails its arm. */
const FLAP: Readonly<Record<string, number>> = { leftShoulder: 38, rightShoulder: 38 };

const WINGED: Readonly<Record<string, Winged>> = {
  "take-off": { kind: "bird", faces: "along", marks: [{ at: 0 }, { at: 0.4, y: 0.8, z: 0.6 }, { at: 1.6, y: 4, z: 7 }], beats: [{ joints: FLAP, period: 0.14, ramp: 0.05 }] },
  flap: { kind: "bird", faces: "along", marks: [{ at: 0, y: 0 }, { at: 1, y: 3, z: 8 }, { at: 2.5, x: 4, y: 4, z: 22 }, { at: 4, x: 14, y: 4, z: 34 }], beats: [{ joints: FLAP, period: 0.22 }] },
  // The wings rest level between two bouts of beats.
  glide: { kind: "bird", faces: "along", marks: [{ at: 0 }, { at: 1, y: 4, z: 8 }, { at: 3, x: 3, y: 3, z: 26 }, { at: 4.5, x: 8, y: 2, z: 38 }], beats: [{ joints: FLAP, period: 0.2, stops: 1.2 }, { joints: { leftShoulder: 2, rightShoulder: 2 }, period: 1.4, from: 1.2, ramp: 0.3 }] },
  landing: { kind: "bird", marks: [{ at: 0 }, { at: 0.6, y: 3, z: 4, pitch: 10 }, { at: 1.8, y: 2, z: 12, pitch: 25 }, { at: 2.5, y: 0, z: 14, pitch: 0 }], beats: [{ joints: FLAP, period: 0.16, stops: 2.4 }] },
  hover: { kind: "insect", marks: [{ at: 0 }, { at: 0.5, y: 6 }, { at: 1.5, x: 0.6, y: 6.4 }, { at: 2.5, x: -0.4, y: 5.8, z: 0.4 }, { at: 3.5, y: 6 }], beats: [{ joints: { leftWing: 40, rightWing: 40 }, period: 0.01, ramp: 0.1 }] },
  dart: { kind: "insect", faces: "along", marks: [{ at: 0 }, { at: 0.5, y: 4, z: 8 }, { at: 1.2, x: 14, y: 8, z: 30 }, { at: 2, x: -4, y: 5, z: 48 }], beats: [{ joints: { leftWing: 40, rightWing: 40 }, period: 0.01, ramp: 0.1 }] },
};

const CRAFTS = {
  aircraft: () => craftOf(AutoMovieArchetypeAircraft.part({ form: AIRCRAFT_FORM })),
  helicopter: () => craftOf(AutoMovieArchetypeHelicopter.part({ form: HELICOPTER_FORM })),
  spacecraft: () => craftOf(AutoMovieArchetypeSpacecraft.part({ length: 8, width: 4, cabinHeight: 2.75, hatchWidth: 1.4, hatchHeight: 2.1, walkwayLength: 3, walkway: false })),
} as const;

/** The one machine of a case, which stands at the origin until it moves. */
function craftOf(part: IAutoMoviePart): IPlacedModel {
  return placeModel({ declaration: partModel("craft", part), at: ORIGIN });
}

/** Turns of a part in a minute, in degrees per second. */
function rpm(turns: number): number {
  return turns * 6;
}

/** Equal circular arcs with endpoint tangents and optional authored bank roll (degrees). */
export function circled({ radius, degrees, seconds, spans: count, roll = 0 }: IArc): readonly thingMoves.IMark[] {
  const speed = radius * degrees * Math.PI / 180 / seconds;
  const yawRate = degrees / seconds;
  return Array.from({ length: count + 1 }, (_, index) => {
    const share = index / count;
    const angle = degrees * share * Math.PI / 180;
    const sine = AutoMovieGeometryMath.sin(angle);
    const cosine = AutoMovieGeometryMath.cos(angle);
    return {
      at: seconds * share, x: radius * (1 - cosine), y: 0, z: radius * sine,
      velocity: { x: speed * sine, y: 0, z: speed * cosine },
      ...(roll === 0 ? {} : { yaw: degrees * share, roll, rate: { x: 0, y: yawRate, z: 0 } }),
    };
  });
}

type Craft = Omit<IMove, "marks"> & {
  readonly craft: keyof typeof CRAFTS;
  readonly marks: IMove["marks"] | "circle";
};

interface IArc {
  readonly radius: number;
  readonly degrees: number;
  readonly seconds: number;
  readonly spans: number;
  readonly roll?: number;
}

const ARCS = {
  aircraft: { radius: 300, degrees: 60, seconds: 6, spans: 6, roll: -43 },
  helicopter: { radius: 120, degrees: 70, seconds: 7, spans: 6, roll: -20 },
  spacecraft: { radius: 2000, degrees: 20, seconds: 8, spans: 3 },
} as const;

const CRAFT: Readonly<Record<string, Craft>> = {
  "aircraft-pass": { craft: "aircraft", faces: "keyed", marks: "circle", turns: { propeller: rpm(2400) } },
  "aircraft-take-off": {
    craft: "aircraft", turns: { propeller: rpm(2700) },
    marks: [{ at: 0 }, { at: 6, z: 80 }, { at: 9, z: 165, pitch: 8 }, { at: 12, y: 9, z: 255, pitch: 10 }],
  },
  "aircraft-landing": {
    craft: "aircraft", turns: { propeller: rpm(1200) },
    marks: [{ at: 0, pitch: -3 }, { at: 3, y: -8, z: 100, pitch: -3 }, { at: 5, y: -12, z: 162, pitch: 5 }, { at: 6.5, y: -12.5, z: 200, pitch: 4 }, { at: 8, y: -12.5, z: 232 }],
  },
  "helicopter-hover": { craft: "helicopter", turns: { mainRotor: rpm(400) }, marks: [{ at: 0 }, { at: 3, y: 3 }, { at: 5, y: 3, x: 0.15 }, { at: 7, y: 3.1, x: -0.1, z: 0.1 }] },
  "helicopter-pass": { craft: "helicopter", faces: "keyed", turns: { mainRotor: rpm(400) }, marks: "circle" },
  "helicopter-landing": { craft: "helicopter", turns: { mainRotor: rpm(400) }, marks: [{ at: 0, pitch: -4 }, { at: 3, y: -6, z: 26, pitch: 8 }, { at: 6, y: -11, z: 40, pitch: 3 }, { at: 9, y: -12, z: 41 }] },
  // Without power it sinks fast, the nose comes up before the ground and it settles.
  "helicopter-autorotation": {
    craft: "helicopter", turns: { mainRotor: rpm(390) },
    marks: [{ at: 0, pitch: -3 }, { at: 3, y: -26, z: 60, pitch: 0 }, { at: 5, y: -38, z: 92, pitch: 16 }, { at: 6.2, y: -41, z: 101, pitch: 4 }, { at: 7, y: -41.5, z: 103 }],
  },
  "spacecraft-launch": { craft: "spacecraft", marks: [{ at: 0 }, { at: 2, y: 4 }, { at: 5, y: 38, z: 1, pitch: 4 }, { at: 8, y: 120, z: 14, pitch: 14 }] },
  "spacecraft-orbit": { craft: "spacecraft", faces: "along", marks: "circle" },
  "spacecraft-slew": { craft: "spacecraft", marks: [{ at: 0 }, { at: 4, yaw: 60, pitch: 20 }, { at: 5, yaw: 60, pitch: 20 }] },
  // The last metres go straight and slowly along the axis of the port.
  "spacecraft-dock": { craft: "spacecraft", marks: [{ at: 0, yaw: -20 }, { at: 4, x: 3, y: 1, z: 14, yaw: -5 }, { at: 7, x: 4, y: 1, z: 18 }, { at: 12, x: 4, y: 1, z: 20, velocity: { x: 0, y: 0, z: 0.1 } }] },
};
