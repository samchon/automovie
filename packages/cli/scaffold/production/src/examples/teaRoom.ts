import {
  AutoMovieArchetypeDoor,
  AutoMovieArchetypePart,
  AutoMovieArchetypeSeat,
  AutoMovieArchetypeServingTray,
  AutoMovieArchetypeTable,
} from "@automovie/archetypes";
import {
  AutoMovieEnvironmentFocus,
  AutoMovieEnvironmentOpening,
  AutoMovieEnvironmentRoom,
} from "@automovie/environments";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerEnvironment,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentEntryPlaced,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieFilmSound,
  IAutoMovieSequence,
  IAutoMovieShot,
  IAutoMovieStaging,
} from "@automovie/interface";

/** Four named seats around one table in a six-metre square room. */
export function teaRoom(): IAutoMovieEnvironmentFurnishing {
  return seating({ type: "size", width: 6, depth: 6 }, 0);
}

/** Keep the seat keys local to each table, even when the tables share a room. */
function seating(
  room: IAutoMovieEnvironmentFurnishing["room"],
  x: number,
  seat = AutoMovieArchetypeSeat.part({ kind: "dining", mass: 8 }),
): IAutoMovieEnvironmentFurnishing {
  const table = AutoMovieArchetypeTable.part({ kind: "dining", mass: 34 });
  return AutoMovieEnvironmentFocus.compose({
    room,
    focus: {
      id: "table",
      model: { part: table },
      relation: { type: "at", at: { x, z: 0 } },
    },
    stations: {
      id: "seat",
      model: { part: seat },
      relation: { keys: ["north", "east", "south", "west"], gap: 0.5 },
    },
  });
}

/**
 * Cut from the counter to the tray as the door closes.
 *
 * Register the returned environment, staging and sequence together with
 * compiler.replace. Read the sequence with compiler.film.prepare("service").
 * Pass compiler.environment and each view's environment to serviceRoute.
 * The server needs the wider passage even before the door closes. Give
 * the film the returned sound list to keep the kitchen hum at the counter.
 *
 * To change the window seats, call teaService({ window: "stools" }). Pass
 * { window: null } to leave that end empty. Both shots keep the aisle table
 * and follow the tray when you move its counter.
 */
export function teaService(
  { window = "chairs" }: { window?: "chairs" | "stools" | null } = {},
): {
  environment: IAutoMovieEnvironmentDeclaration;
  staging: IAutoMovieStaging;
  sequence: IAutoMovieSequence;
  sound: IAutoMovieFilmSound;
} {
  const hall = { type: "room", room: ["house", "ground", "hall"] } as const;
  const counter = AutoMovieArchetypeTable.part({
    kind: "counter", height: 0.9, length: 1.6, depth: 0.6, mass: 40,
  });
  const environment: IAutoMovieEnvironmentDeclaration = {
    type: "environment", id: "tea",
    axes: { door: ["open", "closed"] }, choices: { door: "open" },
    entries: [
      house("open"), house("closed"),
      {
        id: "kitchen", type: "place",
        content: AutoMovieEnvironmentRoom.furnishedRoom({
          room: { type: "room", room: ["house", "ground", "prep"] },
          pieces: [
            { id: "counter", model: counter, relation: { type: "at", at: { x: 0, z: -1 } } },
            {
              id: "tray", model: AutoMovieArchetypeServingTray.part(),
              relation: { type: "on", piece: "counter", site: "top" },
            },
          ],
        }),
      },
      { id: "aisle", type: "place", content: seating(hall, -3) },
      ...(window === null ? [] : [{
        id: "window", type: "place" as const,
        content: seating(hall, 3, window === "stools"
          ? AutoMovieArchetypeSeat.part({ kind: "stool", mass: 5 })
          : undefined),
      }]),
      lamp("overhead", 0, 120), lamp("side", 1.5, 60),
    ],
    lightSets: [
      { id: "working", entries: ["overhead", "side"], image: null },
      { id: "closing", entries: ["side"], image: null },
    ],
  };
  const staging: IAutoMovieStaging = {
    id: "shift", type: "staging",
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    gravity: { x: 0, y: -9.81, z: 0 }, clearance: null,
    end: { type: "instant", id: "end" },
    bodies: [{
      id: "tea", rig: { type: "reference", target: "environment", id: environment.id },
      fixed: true, start: {
        in: { type: "world" },
        place: { position: { x: 0, y: 0, z: 0 }, rotation: STILL },
      },
    }],
    statements: [
      { type: "instant", id: "cut", at: { type: "second", second: 2 } },
      { type: "instant", id: "end", at: { type: "second", second: 4 } },
      {
        type: "set", id: "shut", occurrence: ["tea"], axis: "door",
        to: "closed", at: { type: "instant", id: "cut" },
      },
    ],
  };
  const sequence: IAutoMovieSequence = {
    type: "sequence", id: "service", name: null, rate: { numerator: 24, denominator: 1 },
    entries: [shot("wide", "working", 0, 2, -1), shot("detail", "closing", 2, 4, -2.5)]
      .map((shot) => ({ type: "play" as const, id: shot.id, shot, playbackRate: 1, trim: null, transition: null })),
  };
  // Continuous kitchen hum through both two-second shots at 24 frames per second.
  const sound: IAutoMovieFilmSound = {
    lines: [], cues: [], speakers: [],
    roomTone: [{
      id: "kitchen", startFrame: 0, endFrame: 96,
      levelDbfs: -48, tiltDbPerOctave: -3, seed: 7,
      source: { type: "site", path: ["kitchen", "counter"] },
    }],
  };
  return { environment, staging, sequence, sound };
}

/** Only the hinge differs between the two states of this storey. */
function house(option: "open" | "closed"): IAutoMovieEnvironmentEntryPlaced {
  const door = AutoMovieArchetypeDoor.part({ hinge: "right", hardware: "lever" });
  return {
    type: "place", id: "house", when: { axis: "door", option },
    content: {
      type: "building", wallThickness: 0.2, slabThickness: 0.2,
      finish: { color: "#cbc1ab", material: "wood", roughness: 0.7 },
      levels: [{
        id: "ground", height: 3,
        rooms: [
          { id: "prep", outline: { type: "rectangle", x: -6, z: -6, width: 12, depth: 6 } },
          { id: "hall", outline: { type: "rectangle", x: -6, z: 0, width: 12, depth: 6 } },
        ],
        openings: [
          {
            id: "door", kind: "door", wall: { from: "prep", to: "hall" },
            along: { align: "center", offset: -2 },
            fill: {
              type: "model", model: AutoMovieArchetypePart.use(door), aperture: "aperture",
              joints: ["hinge"], values: { hinge: option === "open" ? 90 : 0 },
            },
          },
          AutoMovieEnvironmentOpening.betweenRooms({
            id: "pass", kind: "passage", from: "prep", to: "hall",
            along: { align: "center", offset: 2 }, width: 1.6, height: 2.2,
          }),
        ],
      }],
    },
  };
}

const STILL = { x: 0, y: 0, z: 0, w: 1 };

function lamp(id: string, x: number, intensity: number): IAutoMovieEnvironmentEntryPlaced {
  return {
    id, type: "place", place: { offset: { x, y: 2.5, z: -3 } },
    content: {
      type: "light",
      light: { type: "point", intensity, range: 6, color: { r: 1, g: 0.9, b: 0.8, a: null, hex: null } },
    },
  };
}

/** Both cameras look down the kitchen towards the tray's serving surface. */
function shot(id: string, lightSet: string, start: number, end: number, z: number): IAutoMovieShot {
  const tray = { type: "body", body: "tea", frame: "kitchen/tray/rest" } as const;
  return {
    type: "shot", id, name: null, lightSet,
    scene: {
      type: "scene", id: id + "-scene", name: null,
      staging: { type: "reference", target: "staging", id: "shift" },
      environment: { type: "reference", target: "environment", id: "tea" },
    },
    source: { start: { type: "second", seconds: start }, end: { type: "second", seconds: end } },
    subjects: [{
      id: "tray", frames: [tray], environment: [{ path: ["kitchen", "tray", "rest"] }],
      hard: { left: 0.05, right: 0.95, top: 0.05, bottom: 0.95 }, dead: null,
    }],
    placement: { type: "fixed", frame: { position: { x: 0, y: 1.1, z }, rotation: STILL } },
    solve: { type: "track" }, focus: { type: "frame", frame: tray },
    lens: { focalLength: 35, sensorWidth: 36, sensorHeight: 24, shiftX: 0, shiftY: 0, near: 0.1, far: 100 },
    exposure: { aperture: 4, shutter: 1 / 48, iso: 400, circleOfConfusion: 0.03 },
    clearance: { type: "refuse", radius: 0.1 },
  };
}

/** Reserve a metre square so the server can turn with the tray and elbows out. */
export function serviceRoute(
  reader: IAutoMovieCompilerEnvironment,
  environment: IAutoMovieCompiledEnvironment,
) {
  return reader.linkRoute({
    environment, from: "tea/house/ground/prep", to: "tea/house/ground/hall",
    body: {
      shapes: [{
        kind: "box", id: "server", material: "fabric",
        halfExtents: { x: 0.5, y: 0.9, z: 0.5 },
        transform: { position: { x: 0, y: 0.9, z: 0 }, rotation: STILL },
      }],
      contacts: [{ x: 0, z: 0 }], turning: { radius: 0, courses: [0] },
      slope: 0, step: 0.1, gap: 0.1,
    },
  });
}
