import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { nclose, qclose, vclose } from "@automovie/config";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentRide,
  IAutoMovieEnvironmentRideCar,
  IAutoMovieEnvironmentStation,
  IAutoMovieError,
  IAutoMovieMaterial,
  IAutoMovieModel,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreMotionPath } from "../../../motion/trajectory/AutoMovieCoreMotionPath";
import { AutoMovieCoreSpace } from "../../../space/AutoMovieCoreSpace";
import { compileEnvironment } from "../compileEnvironment";
import { createEnvironmentMemory } from "../createEnvironmentMemory";

describe("draftEnvironmentRide", (): void => {
  it("stands cars and platforms on the path that motions read in the world", (): void => {
    // A quarter turn lays the path along the world's +X.
    const place = compile([
      {
        id: "coaster",
        content: ride({}),
        place: {
          offset: { x: 5, y: 1, z: 2 },
          turn: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
        },
      },
    ]);
    assert.ok(vclose(at(place, "coaster/front"), { x: 15, y: 1, z: 2 }));
    assert.ok(vclose(at(place, "coaster/rear"), { x: 8, y: 1, z: 2 }));
    // The boarding site lies 0.5 m off the car's middle, which is world -Z.
    assert.ok(vclose(at(place, "coaster/front/board"), { x: 15, y: 1.4, z: 1.5 }));
    assert.ok(vclose(at(place, "coaster/stops/gate"), { x: 17, y: 1.4, z: 1.5 }));
    const track = place.tracks["coaster"]!;
    assert.deepEqual(track.rest, { front: 10, rear: 3 });
    assert.deepEqual(track.stops, { gate: 12 });
    const path = AutoMovieCoreMotionPath.prepare(track.path);
    assert.ok(path.success);
    const { point, rotation } = path.value.at(track.rest["front"]!);
    assert.ok(vclose(point, at(place, "coaster/front")));
    assert.ok(qclose(rotation, place.anchors["coaster/front"]!.rotation));
    assert.deepEqual(
      place.stage.set.map(({ node }): string => node),
      [
        "yard/coaster/track",
        "yard/coaster/stops/gate",
        "yard/coaster/front",
        "yard/coaster/rear",
      ],
    );
    assert.deepEqual(
      place.runtime.props.map(({ node }): string => node),
      ["yard/coaster/front", "yard/coaster/rear"],
    );
    // The platform begins 0.1 m past the threshold's edge at 0.6 m.
    const heightAt = AutoMovieCoreSpace.prepareHeightAt(place.stage.space!);
    assert.ok(nclose(heightAt(17, 2 - 0.71)!, 1.4));
    assert.ok(nclose(heightAt(17, 2 - 2.69)!, 1.4));
    assert.equal(heightAt(17, 2 - 0.69), null);
    assert.equal(heightAt(17, 2 - 2.71), null);
  });

  it("lets a car slide along a platform that touches it", (): void => {
    const place = compile([
      { id: "coaster", content: ride({ stations: [{ ...GATE, gap: 0 }] }) },
    ]);
    assert.ok(vclose(at(place, "coaster/stops/gate"), { x: 0.5, y: 0.4, z: 12 }));
  });

  it("lays a platform along the whole threshold even when stated shorter", (): void => {
    // The boarding site is 0.8 m deep about z 12, and the station states 0.3 m.
    const place = compile([
      { id: "coaster", content: ride({ stations: [{ ...GATE, length: 0.3 }] }) },
    ]);
    const heightAt = AutoMovieCoreSpace.prepareHeightAt(place.stage.space!);
    for (const z of [11.61, 12, 12.39])
      assert.ok(nclose(heightAt(1.7, z)!, 0.4));
    assert.equal(heightAt(1.7, 11.59), null);
    assert.equal(heightAt(1.7, 12.41), null);
  });

  it("builds one platform for a loop's start and finish, and none of another look", (): void => {
    const side: number = 40;
    const path: IAutoMovieEnvironmentRide["path"] = {
      points: [
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 0, z: side },
        { x: -side, y: 0, z: side },
        { x: -side, y: 0, z: 0 },
      ],
      join: "smooth",
      closed: true,
    };
    const prepared = AutoMovieCoreMotionPath.prepare(path);
    assert.ok(prepared.success);
    const start: IAutoMovieEnvironmentStation = { ...GATE, id: "start", at: 0, gap: 1 };
    const finish: IAutoMovieEnvironmentStation = {
      ...start,
      id: "finish",
      at: prepared.value.length,
    };
    const place = compile([
      { id: "coaster", content: ride({ path, stations: [start, finish] }) },
    ]);
    assert.ok(
      vclose(at(place, "coaster/stops/start"), at(place, "coaster/stops/finish")),
    );
    assert.equal(place.stage.space!.walkable.length, 1);
    const errors = refuse([
      {
        id: "coaster",
        content: ride({
          path,
          stations: [start, { ...finish, finish: { color: "#102030" } }],
        }),
      },
    ]);
    assert.deepEqual(
      errors.map(({ path: where }) => where),
      ["entries.coaster.content.stations.finish"],
    );
    const metallic = refuse([
      {
        id: "coaster",
        content: ride({
          path,
          stations: [
            start,
            { ...finish, finish: { ...GATE.finish, metallic: 0.55 } },
          ],
        }),
      },
    ]);
    assert.deepEqual(
      metallic.map(({ path: where }) => where),
      ["entries.coaster.content.stations.finish"],
    );
  });

  it("paints metallic rail finishes, keeps an absent metallic at zero and shares equal materials", (): void => {
    const base = {
      color: "#696f7d",
      roughness: 0.52,
      material: "steel",
    } as const;
    const material = (metallic?: number): IAutoMovieMaterial => {
      const placed = compile([
        {
          id: "coaster",
          content: ride({
            rail: {
              ...RAIL,
              finish: {
                ...base,
                ...(metallic === undefined ? {} : { metallic }),
              },
            },
          }),
        },
      ]);
      const track = placed.stage.set.find(
        ({ node }) => node === "yard/coaster/track",
      )!;
      const model = placed.runtime.models.find(
        ({ id }) => id === track.model,
      )!;
      return model.materials[0]!;
    };
    const omitted = material();
    const zero = material(0);
    const one = material(1);
    const metal = material(0.55);
    assert.equal(omitted.metallic, 0);
    assert.deepEqual(zero, omitted);
    assert.equal(one.metallic, 1);
    assert.match(one.id, /-metal1(?:-|$)/);
    assert.notEqual(one.id, omitted.id);
    assert.equal(metal.metallic, 0.55);
    assert.match(metal.id, /-metal0\.55(?:-|$)/);
    assert.notEqual(metal.id, omitted.id);
  });

  it("refuses invalid metallic finish factors with truthful paths and no live result", (): void => {
    for (const metallic of [
      -0.1,
      1.1,
      Number.NaN,
      Number.POSITIVE_INFINITY,
    ]) {
      const finish = { ...RAIL.finish, metallic };
      const content = ride({ rail: { ...RAIL, finish } });
      const snapshot = structuredClone(content);
      const memory = createEnvironmentMemory();
      const result = compileEnvironment(
        { id: "yard", entries: [{ id: "coaster", content }] },
        memory,
      );
      assert.ok(!result.success);
      assert.equal(result.value, null);
      assert.deepEqual(content, snapshot);
      assert.deepEqual(
        result.errors.map(({ path }) => path),
        ["entries.coaster.content.rail.finish"],
      );
      assert.deepEqual(result.errors[0]!.value, finish);
      assert.ok(
        result.errors[0]!.reason.includes(
          `its metallic of ${metallic} lies outside 0 to 1`,
        ),
        result.errors[0]!.reason,
      );
      const valid = compileEnvironment(
        {
          id: "yard",
          entries: [{ id: "coaster", content: ride({}) }],
        },
        memory,
      );
      assert.ok(valid.success, JSON.stringify(valid));
    }
    const station = refuse([
      {
        id: "coaster",
        content: ride({
          stations: [
            {
              ...GATE,
              finish: { ...GATE.finish, metallic: -0.1 },
            },
          ],
        }),
      },
    ]);
    assert.deepEqual(
      station.map(({ path }) => path),
      ["entries.coaster.content.stations.gate.finish"],
    );
    assert.ok(
      station[0]!.reason.includes(
        "its metallic of -0.1 lies outside 0 to 1",
      ),
      station[0]!.reason,
    );
  });

  it("names the car, the place and the depth of what a platform is in the way of", (): void => {
    // The path bends toward the platform after the station.
    const errors = refuse([
      {
        id: "coaster",
        content: ride({
          path: {
            points: [
              { x: 0, y: 0, z: 0 },
              { x: 0, y: 0, z: 12 },
              { x: 4, y: 0, z: 20 },
            ],
            join: "smooth",
          },
          stations: [{ ...GATE, at: 6, length: 12 }],
        }),
      },
    ]);
    assert.equal(errors.length, 1);
    assert.equal(errors[0]!.path, "entries.coaster.content.stations.gate");
    assert.match(errors[0]!.reason, /the car "front" at [\d.]+ m along the path/);
    assert.ok((errors[0]!.value as number) > 0);
  });

  it("refuses a platform under a banked or climbing track with the rise", (): void => {
    const errors = refuse([
      {
        id: "coaster",
        content: ride({ path: { points: LINE, tilt: [30, 30] } }),
      },
    ]);
    // The platform spans 0.7 to 2.7 m of a track banked by 30 degrees, and the
    // car's box reaches into none of it.
    assert.deepEqual(
      errors.map(({ path }) => path),
      ["entries.coaster.content.stations.gate"],
    );
    assert.ok(nclose(errors[0]!.value as number, 2 * 0.5));
  });

  it("states the change of tilt that levels a loop's platform", (): void => {
    const points = [
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 12 },
      { x: 0, y: 0, z: 18 },
      { x: -8, y: 3, z: 26 },
      { x: -16, y: 5, z: 18 },
      { x: -16, y: 1, z: 0 },
      { x: -8, y: 0, z: -14 },
      { x: 0, y: 0, z: -6 },
    ];
    const loop = (tilt: number): IAutoMovieEnvironmentEntry[] => [
      {
        id: "coaster",
        content: ride({
          path: { points, closed: true, tilt: points.map((): number => tilt) },
          stations: [{ ...GATE, at: 6 }],
        }),
      },
    ];
    const [error, ...others] = refuse(loop(0));
    assert.deepEqual(others, []);
    const change: number = Number(
      /tilt there by (\S+) degrees/u.exec(error!.fix)![1],
    );
    assert.ok(Math.abs(change) > 0);
    compile(loop(change));
  });

  it("reports every independent fault at once", (): void => {
    const errors = refuse([
      {
        id: "coaster",
        content: ride({
          rail: { ...RAIL, gauge: 0.1, segments: 0 },
          cars: [FRONT, { ...REAR, rest: 9 }, { ...REAR, id: "front", rest: 41 }],
          stations: [
            { ...GATE, at: 50, width: 0 },
            { ...GATE, id: "none", car: "ghost" },
            { ...GATE, id: "blind", car: "rear" },
          ],
        }),
      },
    ]);
    assert.deepEqual(
      errors.map(({ path }) => path.replace("entries.coaster.content.", "")),
      [
        "cars.front",
        "rail.gauge",
        "rail.segments",
        "cars.front.rest",
        "cars.rear.rest",
        "stations.gate.width",
        "stations.gate.at",
        "stations.none.car",
        "stations.blind.car",
      ],
    );
    // Two cars 1.6 m long stand 1 m apart.
    assert.match(errors[4]!.reason, /by 0\.6\d* m/);
  });

  it("refuses a path that no car can run on by the place of its fault", (): void => {
    const errors = refuse([
      {
        id: "coaster",
        content: ride({ path: { points: [LINE[0]!, LINE[0]!, LINE[1]!] } }),
      },
    ]);
    assert.deepEqual(
      errors.map(({ path }) => path),
      ["entries.coaster.content.path.points.1"],
    );
  });

  it("refuses a non-finite rail width without a second finding for its gauge", (): void => {
    const errors = refuse([
      {
        id: "coaster",
        content: ride({ rail: { ...RAIL, width: Number.NaN } }),
      },
    ]);
    assert.deepEqual(
      errors.map(({ path }) => path),
      ["entries.coaster.content.rail.width"],
    );
  });

  it("refuses non-finite and negative ride fields in declaration order", (): void => {
    const errors = refuse([
      {
        id: "coaster",
        content: ride({
          rail: { ...RAIL, height: Number.NaN },
          stations: [
            {
              ...GATE,
              length: 0,
              width: Number.NaN,
              thickness: -1,
              gap: -0.1,
              at: Number.NaN,
              finish: { color: "red" },
            },
          ],
        }),
      },
    ]);
    assert.deepEqual(
      errors.map(({ path, value }) => [
        path.slice("entries.coaster.content.".length),
        value,
      ]),
      [
        ["rail.height", Number.NaN],
        ["stations.gate.length", 0],
        ["stations.gate.width", Number.NaN],
        ["stations.gate.thickness", -1],
        ["stations.gate.gap", -0.1],
        ["stations.gate.at", Number.NaN],
        ["stations.gate.finish", { color: "red" }],
      ],
    );
  });

  it("refuses a non-finite path and a tilted ride with a platform", (): void => {
    const badPath = refuse([
      {
        id: "coaster",
        content: ride({
          path: {
            points: [
              { x: Number.NaN, y: 0, z: 0 },
              { x: 0, y: 0, z: 10 },
            ],
            tilt: [Number.POSITIVE_INFINITY, 0],
            up: { x: Number.NaN, y: 1, z: 0 },
          },
        }),
      },
    ]);
    assert.deepEqual(
      badPath.map(({ path }) => path.slice("entries.coaster.content.".length)),
      ["path.points.0", "path.tilt.0", "path.up"],
    );
    const tilted = refuse([
      {
        id: "coaster",
        content: ride({}),
        place: {
          turn: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
        },
      },
    ]);
    assert.deepEqual(
      tilted.map(({ path }) => path),
      ["entries.coaster.content.space"],
    );
    assert.match(tilted[0]!.reason, /leans/);
  });

  it("refuses a car with no measured part", (): void => {
    const empty: IAutoMovieModel = {
      id: "empty",
      name: "empty",
      origin: "generated",
      parts: [],
      skeleton: null,
      body: null,
      materials: [],
      asset: null,
    };
    const errors = refuse([
      {
        id: "coaster",
        content: ride({
          cars: [
            FRONT,
            { ...REAR, model: { type: "compiled", model: empty } },
          ],
        }),
      },
    ]);
    assert.deepEqual(
      errors.map(({ path, value }) => [path, value]),
      [["entries.coaster.content.cars.rear.model", "empty"]],
    );
    assert.match(errors[0]!.reason, /no measured part/);
  });

  it("refuses a boarding site that faces across the car or turns its back on the car's up", (): void => {
    const rotated = (rotation: {
      x: number;
      y: number;
      z: number;
      w: number;
    }): IAutoMovieModel => ({
      ...CAR,
      affordances: CAR.affordances!.map((site) =>
        site.id === "board"
          ? { ...site, frame: { ...site.frame, rotation } }
          : site,
      ),
    });
    const yaw = (degrees: number): { x: number; y: number; z: number; w: number } => {
      const half: number = (degrees * Math.PI) / 360;
      return { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) };
    };
    const entries = (model: IAutoMovieModel): IAutoMovieEnvironmentEntry[] => [
      {
        id: "coaster",
        content: ride({
          cars: [
            { ...FRONT, model: { type: "compiled", model } },
            REAR,
          ],
        }),
      },
    ];
    compile(entries(rotated(yaw(180))));
    for (const rotation of [
      yaw(90),
      yaw(270),
      { x: 1, y: 0, z: 0, w: 0 },
    ]) {
      const errors = refuse(entries(rotated(rotation)));
      assert.deepEqual(
        errors.map(({ path }) => path),
        ["entries.coaster.content.stations.gate"],
      );
      assert.match(
        errors[0]!.reason,
        /boarding site "board".*level, upward and side-aligned/,
      );
    }
  });

  it("refuses a boarding site that names no side or has no positive size", (): void => {
    const withBoard = (
      change: (site: NonNullable<IAutoMovieModel["affordances"]>[number]) => NonNullable<
        IAutoMovieModel["affordances"]
      >[number],
    ): IAutoMovieModel => ({
      ...CAR,
      affordances: CAR.affordances!.map((site) =>
        site.id === "board" ? change(site) : site,
      ),
    });
    const centered = withBoard((site) => ({
      ...site,
      frame: {
        ...site.frame,
        translation: { ...site.frame.translation, x: 0 },
      },
    }));
    const flat = withBoard((site) => ({ ...site, width: 0 }));
    for (const [model, boarding, reason] of [
      [CAR, "ghost", /no surface/],
      [centered, "board", /lies on the middle/],
      [flat, "board", /no positive width/],
    ] as const) {
      const errors = refuse([
        {
          id: "coaster",
          content: ride({
            cars: [
              {
                ...FRONT,
                boarding,
                model: { type: "compiled", model },
              },
            ],
          }),
        },
      ]);
      assert.deepEqual(
        errors.map(({ path, value }) => [path, value]),
        [["entries.coaster.content.cars.front.boarding", boarding]],
      );
      assert.match(errors[0]!.reason, reason);
    }
  });
});

const LINE: IAutoMovieVector3[] = [
  { x: 0, y: 0, z: 0 },
  { x: 0, y: 0, z: 40 },
];

const RAIL = {
  gauge: 0.9,
  width: 0.1,
  height: 0.12,
  segments: 8,
  finish: { color: "#303030", material: "steel" },
} as const;

/** A box 1.2 m wide, 1 m high and 1.6 m long with a threshold at 0.4 m. */
const CAR: IAutoMovieModel = {
  id: "car",
  name: "car",
  origin: "generated",
  parts: [
    {
      id: "body",
      name: null,
      geometry: {
        type: "primitive",
        shape: { type: "box", width: 1.2, height: 1, depth: 1.6 },
      },
      material: null,
      attachedBone: null,
      transform: {
        translation: { x: 0, y: 0.55, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
    },
  ],
  skeleton: null,
  body: null,
  materials: [],
  affordances: [
    {
      id: "board",
      kind: "surface",
      extent: null,
      frame: {
        translation: { x: 0.5, y: 0.4, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      width: 0.2,
      depth: 0.8,
    },
  ],
  asset: null,
};

const FRONT: IAutoMovieEnvironmentRideCar = {
  id: "front",
  model: { type: "compiled", model: CAR },
  boarding: "board",
  rest: 10,
};

const REAR: IAutoMovieEnvironmentRideCar = {
  id: "rear",
  model: { type: "compiled", model: CAR },
  rest: 3,
};

const GATE: IAutoMovieEnvironmentStation = {
  id: "gate",
  car: "front",
  at: 12,
  length: 6,
  width: 2,
  thickness: 0.2,
  gap: 0.1,
  finish: { color: "#a08050", material: "wood" },
};

function ride(
  rest: Partial<IAutoMovieEnvironmentRide>,
): IAutoMovieEnvironmentRide {
  return {
    type: "ride",
    path: { points: LINE },
    rail: RAIL,
    cars: [FRONT, REAR],
    stations: [GATE],
    ...rest,
  };
}

function at(
  place: IAutoMovieCompiledEnvironment,
  anchor: string,
): IAutoMovieVector3 {
  return place.anchors[anchor]!.translation;
}

function compile(
  entries: IAutoMovieEnvironmentEntry[],
): IAutoMovieCompiledEnvironment {
  const result = compileEnvironment(
    { id: "yard", entries },
    createEnvironmentMemory(),
  );
  if (!result.success)
    assert.fail(
      result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"),
    );
  return result.value;
}

function refuse(
  entries: IAutoMovieEnvironmentEntry[],
): readonly IAutoMovieError[] {
  const result = compileEnvironment(
    { id: "yard", entries },
    createEnvironmentMemory(),
  );
  assert.ok(!result.success);
  return result.errors;
}
