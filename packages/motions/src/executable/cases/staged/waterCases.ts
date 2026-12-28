import { AutoMovieArchetypeDinghy, AutoMovieArchetypeScenicShip } from "@automovie/archetypes";
import { AutoMovieGeometryMath } from "@automovie/geometry";

import { placeModel } from "../../../internal/test/staging/placeModel";
import type { IStagedCase } from "./IStagedCase";
import { beastCase } from "./beastCase";
import { movedCase } from "./movedCase";
import { partModel } from "./partModel";
import { placeBeast } from "./placeBeast";
import { thingMoves } from "./thingMoves";
import { ORIGIN } from "../../../internal/statement/ORIGIN";

/**
 * Animals swim and boats ride the waves.
 *
 * Way and beat are declared: a wave runs down the body or the arms while the animal goes on, and
 * a hull rises, pitches and rolls by a slow table of its own. No water bears or drags anything.
 * Ways of animals are shares of their own length, and those of boats are metres. All are chosen.
 */
export function waterCases(model = partModel.from): readonly IStagedCase[] {
  return [
    ...Object.entries(SWIMMERS).map(([name, row]) => swims(`water-${name}`, row, model)),
    ...Object.entries(BOATS).map(([name, row]) => movedCase(`water-${name}`, [row])),
  ];
}

interface ISwimmer extends Omit<thingMoves.IMove, "thing"> {
  readonly kind: placeBeast.Kind;

  /** Lengths above the ground at which it begins. */
  readonly high: number;
}

function swims(name: string, { kind, high, marks, ...move }: ISwimmer, model: typeof partModel.from): IStagedCase {
  return beastCase(name, {
    beasts: () => ({ swimmer: placeBeast(kind, { at: (size) => ({ x: 0, y: high * size, z: 0 }) }, model) }),
    does: ({ swimmer: { animal, size } }) => ({
      seconds: (move.lasts ?? marks.at(-1)!.at) + 0.2,
      statements: thingMoves({ thing: animal, ...move, marks: marks.map(({ x = 0, y = 0, z = 0, ...mark }) => ({ ...mark, x: x * size, y: y * size, z: z * size })) }),
    }),
  });
}

/** Joints in a row with amplitudes that grow toward the end. */
function row(count: number, name: (index: number) => string, first: number, last: number): Readonly<Record<string, number>> {
  return Object.fromEntries(Array.from({ length: count }, (_, index) => [name(index + 1), first + ((last - first) * index) / Math.max(count - 1, 1)]));
}

const TROUT = row(5, (index) => `segment${index}`, 4, 16);
const ADDER = row(11, (index) => `segment${index}`, 22, 30);
const ARMS = row(8, (index) => `arm${index}`, 12, 12);
const TENTACLES = row(8, (index) => `tentacle${index}`, 14, 14);

const SWIMMERS: Readonly<Record<string, ISwimmer>> = {
  "fish-cruise": { kind: "fish", high: 2, faces: "along", marks: [{ at: 0 }, { at: 2, x: 0.5, z: 3 }, { at: 4, x: -0.5, z: 6 }], beats: [{ joints: TROUT, period: 0.5, trails: 0.08 }] },
  "fish-start": { kind: "fish", high: 2, marks: [{ at: 0 }, { at: 0.1, yaw: 50 }, { at: 0.5, x: 2.5, z: 1.8, yaw: 60 }, { at: 1.5, x: 5, z: 3.2, yaw: 60 }], beats: [{ joints: row(5, (index) => `segment${index}`, 14, 26), period: 0.22, trails: 0.03, ramp: 0.05, stops: 0.8 }] },
  "fish-hover": { kind: "fish", high: 2, marks: [{ at: 0 }, { at: 1.5, y: 0.05 }, { at: 3, y: 0 }], beats: [{ joints: TROUT, period: 1.5, trails: 0.2 }] },
  "fish-leap": { kind: "fish", high: 0.5, faces: "along", marks: [{ at: 0 }, { at: 0.4, y: 1.4, z: 1.2 }, { at: 0.7, y: 1.8, z: 2.2 }, { at: 1.2, y: -0.2, z: 3.8 }], beats: [{ joints: TROUT, period: 0.2, trails: 0.03 }] },
  "snake-swims": { kind: "snake", high: 0.3, marks: [{ at: 0 }, { at: 3, z: 1.8 }], beats: [{ joints: ADDER, period: 0.9, trails: 0.09 }] },
  // On the ground the same wave goes on more slowly.
  "snake-crawls": { kind: "snake", high: 0, marks: [{ at: 0 }, { at: 4, z: 1.2 }], beats: [{ joints: ADDER, period: 1.6, trails: 0.16 }] },
  // Each beat of the mantle throws the squid on, tail first, and it glides between two of them.
  "squid-jets": {
    kind: "squid", high: 3, marks: [{ at: 0 }, { at: 0.4, z: -1.4 }, { at: 1.2, z: -2 }, { at: 1.6, z: -3.4 }, { at: 2.4, z: -4 }],
    beats: [{ joints: ARMS, period: 1.2 }],
  },
  "squid-hovers": { kind: "squid", high: 3, marks: [{ at: 0 }, { at: 1.5, y: 0.1 }, { at: 3 }], beats: [{ joints: ARMS, period: 1.5, trails: 0.1 }] },
  "jellyfish-pulses": {
    kind: "jellyfish", high: 2, marks: [{ at: 0 }, { at: 0.6, y: 0.5 }, { at: 1.8, y: 0.7 }, { at: 2.4, y: 1.2 }, { at: 3.6, y: 1.4 }],
    beats: [{ joints: TENTACLES, period: 1.8, trails: 0.05 }],
  },
};

type Boat = movedCase.IRow;

function ship(kind: keyof typeof SHIPS): Boat["make"] {
  return () => placeModel({ declaration: partModel("ship", AutoMovieArchetypeScenicShip.part({ ...SHIPS[kind] })), at: ORIGIN });
}

/** Chosen sizes, metres. */
const SHIPS = {
  sail: { kind: "squareSail", length: 44, beam: 9, draft: 2.4, freeboard: 2.5 },
  cutter: { kind: "wheelhouse", length: 19, beam: 5.4, draft: 1.1, freeboard: 1 },
  galley: { kind: "oared", length: 20, beam: 4.4, draft: 0.8, freeboard: 0.65 },
} as const;

const dinghy: Boat["make"] = () => placeModel({ declaration: partModel("dinghy", AutoMovieArchetypeDinghy.part({ mass: 82 })), at: ORIGIN });

/** A hull that goes on over a swell: it rises, noses up before the crest and rolls with a slower beat. */
function swell({ seconds, speed, high, period, pitch, roll }: { readonly seconds: number; readonly speed: number; readonly high: number; readonly period: number; readonly pitch: number; readonly roll: number }): readonly thingMoves.IMark[] {
  const count: number = Math.ceil((seconds / period) * 8);
  return Array.from({ length: count + 1 }, (_, index) => {
    const at: number = (seconds * index) / count, turn: number = (2 * Math.PI * at) / period;
    return { at, y: high * AutoMovieGeometryMath.sin(turn), z: speed * at, pitch: pitch * AutoMovieGeometryMath.cos(turn), roll: roll * AutoMovieGeometryMath.sin(turn / 1.4) };
  });
}

/** The strokes of the oars: the sweep leads, and the blades dip as it goes aft. */
function oars(count: number, period: number): readonly thingMoves.IBeat[] {
  const names = (part: string, degrees: number) => Object.fromEntries(["port", "starboard"].flatMap((side) => Array.from({ length: count }, (_, index) => [`${part}-${side}-${index + 1}`, degrees])));
  return [{ joints: names("oarSweep", 25), period }, { joints: names("oarDip", 6), period, ahead: 0.25 }];
}

const BOATS: Readonly<Record<string, Boat>> = {
  "ship-in-swell": { make: ship("sail"), marks: swell({ seconds: 12, speed: 4, high: 0.8, period: 7, pitch: 3, roll: 6 }) },
  "ship-pitching": { make: ship("cutter"), marks: swell({ seconds: 8, speed: 5, high: 0.9, period: 4, pitch: 9, roll: 4 }) },
  "ship-turns": {
    make: ship("cutter"), faces: "along", marks: [{ at: 0 }, { at: 3, z: 12 }, { at: 6, x: 3, z: 23 }, { at: 9, x: 11, z: 30 }, { at: 12, x: 22, z: 32 }],
    keys: { rudder: [[0, 0], [2, 0], [3.5, 20], [10, 20], [12, 0]] },
  },
  "ship-at-anchor": { make: ship("sail"), marks: swell({ seconds: 10, speed: 0, high: 0.25, period: 6, pitch: 1, roll: 2 }) },
  "ship-rowed": { make: ship("galley"), marks: [{ at: 0 }, { at: 8, z: 20 }], beats: oars(4, 2) },
  "dinghy-reaches": { make: dinghy, marks: swell({ seconds: 6, speed: 3, high: 0.15, period: 2.5, pitch: 4, roll: 8 }), keys: { boom: [[0, 45], [6, 45]] } },
  // The bow goes through the wind, the boom and the jib change sides and the hull leans the other way.
  "dinghy-tacks": {
    make: dinghy, marks: [{ at: 0, yaw: 45, roll: -12 }, { at: 2, x: 3.5, z: 3.5, yaw: 45, roll: -12 }, { at: 3.5, x: 5, z: 6, yaw: 0, roll: 0 }, { at: 5, x: 4, z: 8.5, yaw: -45, roll: 12 }, { at: 7, x: 0.5, z: 12, yaw: -45, roll: 12 }],
    keys: { boom: [[0, 15], [2.6, 15], [3.6, -15], [7, -15]], jib: [[0, 12], [3, 12], [4, -12], [7, -12]], rudder: [[0, 0], [2, 0], [2.6, 30], [4.6, 30], [5.4, 0]] },
  },
  // The boom flies over from one side to the other as the wind takes it from behind.
  "dinghy-gybes": {
    make: dinghy, marks: [{ at: 0, yaw: 20 }, { at: 2, x: 2, z: 5.5, yaw: 20 }, { at: 3, x: 2.5, z: 8.5, yaw: 0, roll: 6 }, { at: 5, x: 1, z: 14, yaw: -20, roll: -4 }],
    keys: { boom: [[0, 60], [2.5, 60], [3.1, -60], [5, -60]] },
  },
};
