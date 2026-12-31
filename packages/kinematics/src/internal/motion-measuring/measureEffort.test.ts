import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieMeasured, IAutoMovieRig, IAutoMovieRigCoupling, IAutoMovieRigJoint, IAutoMovieRigMass, IAutoMovieRigSite, IAutoMovieRigStrength } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { askBoom } from "../test/askBoom";
import { playStated } from "../test/playStated";
import { createContext } from "./createContext";
import { measureMotion } from "./measureMotion";
import { sourceEffort } from "./sourceEffort";

type ISpan = IAutoMovieMeasured["spans"][number];

const GRAVITY: number = 9.81;
const STILL = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } as const;
const weighs = (mass: number): IAutoMovieRigMass => ({ mass, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0.1, y: 0.1, z: 0.1 }, products: { x: 0, y: 0, z: 0 } });
const gives = (most: number): IAutoMovieRigStrength => ({ raising: { most }, lowering: { most } });

interface IPress {
  /** Kilograms on the slide. */
  readonly load: number;

  /** What ties the slide `tray` to the shaft `drum`. */
  readonly coupling: IAutoMovieRigCoupling;

  /** Newton metres of the shaft. */
  readonly drum?: number;

  /** Newtons of the slide. */
  readonly tray?: number;
}

/** A stand that carries a balanced shaft and an upright slide with a load, both at rest. */
const press = ({ load, coupling, drum, tray }: IPress, asked: "drum" | "tray", values: { readonly drum: number; readonly tray: number }): ISpan => {
  const rig: IAutoMovieRig = {
    type: "rig", id: "press",
    links: [{ id: "stand", mass: weighs(20), solids: [] }, { id: "shaft", mass: weighs(3), solids: [] }, { id: "table", mass: weighs(load), solids: [] }],
    joints: [
      {
        id: "drum", parent: "stand", child: "shaft", frame: STILL,
        motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -360, most: 360 }, rest: 0, ...(drum === undefined ? {} : { strength: gives(drum) }) }] },
      },
      {
        id: "tray", parent: "stand", child: "table", frame: STILL,
        motion: { type: "axes", axes: [{ id: "lift", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0, ...(tray === undefined ? {} : { strength: gives(tray) }) }] },
      },
    ],
    couplings: [coupling],
  };
  return effortOf(rig, asked, values);
};

/** The effort of one coordinate of a rig that the world carries, at rest in a pose. */
const effortOf = (rig: IAutoMovieRig, asked: string, values: Readonly<Record<string, number>>): ISpan => {
  const { staging, schedule, motion } = playStated({ end: 1, bodies: [{ id: "press", rig, fixed: true, values }], statements: [] });
  const { spans } = acceptStaged(measureMotion({
    staging, schedule, motion, interval: { start: 0.5, end: 0.5 }, question: null, measure: 0, side: "right", resolution: 0.01,
    statement: askBoom(staging, { type: "within", measure: { type: "effort", coordinate: { body: "press", of: asked } }, within: { most: 1 }, tolerance: 0.01 }),
  }));
  assert.equal(spans.length, 1);
  return spans[0]!;
};

const shareOf = (span: ISpan): number => {
  assert.ok(span.type === "known", JSON.stringify(span));
  return span.first;
};
const near = (value: number, wanted: number): void => assert.ok(Math.abs(value - wanted) <= 1e-6 * Math.max(1, wanted), `${value} instead of ${wanted}`);

/** A slide that goes `lead` metres for each degree of the shaft. */
const screw = (lead: number, holds: boolean): IAutoMovieRigCoupling => ({
  type: "table", id: "screw", leader: { of: "drum" }, follower: { of: "tray" },
  rows: [{ leader: -360, follower: -360 * lead }, { leader: 360, follower: 360 * lead }], ...(holds ? { holds: true } : {}),
});
/** Metres that the slide goes for one radian of the shaft. */
const armOf = (lead: number): number => (lead * 180) / Math.PI;

describe("The effort of coordinates that a coupling ties", (): void => {
  for (const [load, lead, drum] of [[12, 0.001, 40], [80, -0.0004, 9], [5, 0.02, 200]] as const) {
    const values = { drum: 30, tray: 30 * lead };

    test(`the shaft bears ${load} kg on the slide by the work of both at ${lead} m for each degree`, (): void => {
      const wanted: number = (load * GRAVITY * Math.abs(armOf(lead))) / drum;
      near(shareOf(press({ load, coupling: screw(lead, false), drum }, "drum", values)), wanted);
      const geared: IAutoMovieRigCoupling = {
        type: "sum", id: "geared", terms: [{ coordinate: { of: "tray" }, factor: 1 }, { coordinate: { of: "drum" }, factor: -lead }], range: { least: 0, most: 0 },
      };
      near(shareOf(press({ load, coupling: geared, drum }, "drum", values)), wanted);
      near(shareOf(press({ load, coupling: { ...geared, holds: { of: "tray" } }, drum }, "drum", values)), 0);
    });

    test(`a gear that holds ${load} kg leaves the shaft nothing to bear`, (): void => {
      near(shareOf(press({ load, coupling: screw(lead, true), drum }, "drum", values)), 0);
      near(shareOf(press({ load, coupling: screw(lead, true), drum, tray: 1 }, "tray", values)), 0);
    });

    test(`two that work share ${load} kg as little as they can`, (): void => {
      const tray: number = 300;
      const arm: number = Math.abs(armOf(lead));
      const wanted: number = (load * GRAVITY * arm) / (drum + tray * arm);
      for (const asked of ["drum", "tray"] as const) near(shareOf(press({ load, coupling: screw(lead, false), drum, tray }, asked, values)), wanted);
    });
  }

  test("a rod bears the slide alone at its dead centre, and by the way of its end elsewhere", (): void => {
    const [crank, rod, load, drum]: readonly [number, number, number, number] = [0.1, 0.4, 25, 60];
    const coupling: IAutoMovieRigCoupling = { type: "rod", id: "rod", leader: { of: "drum" }, follower: { of: "tray" }, crank, rod };
    for (const degrees of [0, 40, 90, 200]) {
      const angle: number = (degrees * Math.PI) / 180;
      const x = crank * AutoMovieGeometryMath.sin(angle);
      const y = crank * AutoMovieGeometryMath.cos(angle);
      const height = Math.sqrt(rod * rod - x * x);
      const arm = Math.abs(-x - (crank * crank * AutoMovieGeometryMath.sin(angle) * AutoMovieGeometryMath.cos(angle)) / height);
      near(shareOf(press({ load, coupling, drum }, "drum", { drum: degrees, tray: y + height - crank - rod })), (load * GRAVITY * arm) / drum);
    }
  });

  test("a rod whose end a loop closes passes the load on to the shaft by the work of both", (): void => {
    const [crank, rod, load, shank, drum]: readonly [number, number, number, number, number] = [0.1, 0.4, 25, 4, 60];
    const turns = (id: string, parent: string, child: string, y: number, strength?: IAutoMovieRigStrength): IAutoMovieRigJoint => ({
      id, parent, child, frame: { ...STILL, position: { x: 0, y, z: 0 } },
      motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0, ...(strength && { strength }) }] },
    });
    const rig: IAutoMovieRig = {
      type: "rig", id: "engine",
      links: [["stand", 20], ["shaft", 3], ["shank", shank], ["table", load]].map(([id, mass]) => ({ id: id as string, mass: weighs(mass as number), solids: [] })),
      joints: [
        turns("drum", "stand", "shaft", 0, gives(drum)), turns("wrist", "shaft", "shank", crank),
        {
          id: "tray", parent: "stand", child: "table", frame: { ...STILL, position: { x: 0, y: crank + rod, z: 0 } },
          motion: { type: "axes", axes: [{ id: "lift", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0 }] },
        },
      ],
      sites: [{ id: "tip", on: { type: "link", id: "shank", frame: { ...STILL, position: { x: 0, y: rod, z: 0 } } }, surface: { type: "point" } }],
      couplings: [{ type: "loop", id: "pin", a: "table", b: "tip", hold: { turnZ: { type: "open" } } }],
    };
    for (const degrees of [0, 40, 90, 200]) {
      const angle: number = (degrees * Math.PI) / 180;
      const lean: number = AutoMovieGeometryMath.asin((-crank * AutoMovieGeometryMath.sin(angle)) / rod);
      const values = { drum: degrees, wrist: ((lean - angle) * 180) / Math.PI, tray: crank * AutoMovieGeometryMath.cos(angle) + rod * AutoMovieGeometryMath.cos(lean) - crank - rod };
      const lift: number = -crank * AutoMovieGeometryMath.sin(angle) + crank * AutoMovieGeometryMath.cos(angle) * AutoMovieGeometryMath.tan(lean);
      const wanted: number = (GRAVITY * Math.abs(load * lift - shank * crank * AutoMovieGeometryMath.sin(angle))) / drum;
      for (const asked of ["drum", "wrist"]) near(shareOf(effortOf(rig, asked, values)), wanted);
    }
  });

  test("two bars that a loop pins at their tips bear a load without a strength", (): void => {
    const lean = (id: string, child: string, x: number): IAutoMovieRigJoint => ({
      id, parent: "stand", child, frame: { ...STILL, position: { x, y: 0, z: 0 } },
      motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 }] },
    });
    const tip = (id: string, link: string): IAutoMovieRigSite =>
      ({ id, on: { type: "link", id: link, frame: { ...STILL, position: { x: 0, y: 1, z: 0 } } }, surface: { type: "point" } });
    const rig: IAutoMovieRig = {
      type: "rig", id: "trestle",
      links: [{ id: "stand", mass: weighs(20), solids: [] }, { id: "left", mass: { ...weighs(50), centre: { x: 0, y: 1, z: 0 } }, solids: [] }, { id: "right", mass: weighs(5), solids: [] }],
      joints: [lean("one", "left", -0.6), lean("other", "right", 0.6)],
      sites: [tip("first", "left"), tip("second", "right")],
    };
    const degrees: number = (AutoMovieGeometryMath.asin(0.6) * 180) / Math.PI;
    const values = { one: -degrees, other: degrees };
    const pinned: IAutoMovieRig = { ...rig, couplings: [{ type: "loop", id: "pin", a: "first", b: "second", hold: { turnZ: { type: "open" } } }] };
    near(shareOf(effortOf(pinned, "one", values)), 0);
    assert.equal(effortOf(rig, "one", values).type, "unknown");
  });

  test("a joint that states no strength tells the greatest moment that it had to give over the whole time", (): void => {
    const [arm, mass, turned]: readonly [number, number, number] = [0.3, 20, 60];
    const rig: IAutoMovieRig = {
      type: "rig", id: "lever",
      links: [{ id: "stand", mass: weighs(30), solids: [] }, { id: "beam", mass: { ...weighs(mass), centre: { x: arm, y: 0, z: 0 } }, solids: [] }, { id: "wheel", mass: weighs(2), solids: [] }],
      joints: [["swing", "stand", "beam"], ["spin", "stand", "wheel"]].map(([id, parent, child]) => ({
        id: id!, parent: parent!, child: child!, frame: STILL,
        motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 }] },
      })),
    };
    // Level at the end alone. The slow turn itself is even, so the weight is all that it needs.
    const { staging, schedule, motion } = playStated({ end: 2, bodies: [{ id: "lever", rig, fixed: true, values: { swing: [turned, -turned / 2], spin: 10 } }], statements: [] });
    const ask = (coordinate: number) => sourceEffort(createContext({ staging, schedule, motion }, null), { body: 0, coordinates: Int32Array.of(coordinate), shares: null }, motion.interval);
    const told = [ask(0).read(0, "right"), ask(0).read(2, "left"), ask(0).enclose(0, 2, null)];
    const wanted: number = Number((mass * GRAVITY * arm).toPrecision(3));
    for (const one of told) assert.equal(one.type === "open" ? one.missing : "", `strength of swing of lever, needed up to ${wanted} N*m`);
    const still = ask(1).read(1, "right");
    assert.equal(still.type === "open" ? still.missing : "", "strength of spin of lever, needed up to 0 N*m");
  });

  test("point effort keeps the requested acceleration side when strength is missing", (): void => {
    const rig: IAutoMovieRig = {
      type: "rig", id: "lift",
      links: ["base", "load"].map((id) => ({ id, mass: weighs(2), solids: [] })),
      joints: [{
        id: "tray", parent: "base", child: "load", frame: STILL,
        motion: { type: "axes", axes: [{
          id: "rise", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0,
        }] },
      }],
    };
    const played = playStated({
      end: 2, bodies: [{ id: "lift", rig, fixed: true, values: { tray: [0, 0, 1] } }], statements: [],
    });
    // Height and speed agree at 1 s. The lift stops accelerating there.
    const { motion } = played;
    const index = motion.bodies[0]!.coordinates[0]!;
    const curves = motion.curves.map((curve, i) => i !== index ? curve : {
      ...curve, times: Float64Array.of(0, 1, 2),
      coefficients: Float64Array.of(0, 0, 1, 0, 1, 2, 0, 0),
    });
    const context = createContext({ ...played, motion: { ...motion, curves } }, null);
    const use = { body: 0, coordinates: Int32Array.of(0), shares: null };
    for (const order of [["left", "right"], ["right", "left"]] as const) {
      const ask = sourceEffort(context, use, { start: 1, end: 1 });
      for (const side of [...order, ...order]) {
        const result = ask.read(1, side);
        assert.ok(result.type === "open");
        const force = 2 * (GRAVITY + (side === "left" ? 2 : 0));
        near(result.needed!.value, force);
        assert.equal(result.missing, `strength of tray of lift, needed up to ${Number(force.toPrecision(3))} N`);
      }
    }
  });

  test("a sum with a range bears nothing, so its slide needs a strength of its own", (): void => {
    const coupling: IAutoMovieRigCoupling = {
      type: "sum", id: "room", terms: [{ coordinate: { of: "tray" }, factor: 1 }, { coordinate: { of: "drum" }, factor: 1 }], range: { least: -90, most: 90 }, holds: { of: "tray" },
    };
    near(shareOf(press({ load: 10, coupling, drum: 5, tray: 200 }, "tray", { drum: 0, tray: 0 })), (10 * GRAVITY) / 200);
  });
});
