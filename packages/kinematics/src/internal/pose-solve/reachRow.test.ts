import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GROUND_RIG } from "../test/GROUND_RIG";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { nudgePose } from "../test/nudgePose";
import { stateBodies } from "../test/stateBodies";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";
import type { IPoseRow } from "./IPoseRow";
import { reachRow } from "./reachRow";
import { readState } from "./readState";
import { stateProblem } from "./stateProblem";

/** Metres from the hip to the ankle at full stretch, from the ankle to the sole, and half a side of the sole. */
const [LEG, ANKLE, HALF]: readonly [number, number, number] = [0.875, 0.125, 0.05];

/** Radians by which the foot stands turned. */
const TILT: number = Math.PI / 18;

/** Metres from the hip to the ankle with the knee folded to the end of its range, 170 degrees: the law of cosines. */
const FOLDED: number = Math.sqrt(0.45 * 0.45 + (LEG - 0.45) * (LEG - 0.45) - 2 * 0.45 * (LEG - 0.45) * AutoMovieGeometryMath.cos(Math.PI / 18));

const RIG: IAutoMovieRig = drawChain("leg", [{ length: 0.45 }, { length: LEG - 0.45 }, { length: ANKLE }], {
  sites: [{
    id: "sole", material: "steel", on: { type: "link", id: "link-3", frame: { position: { x: 0, y: ANKLE, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() } },
    surface: { type: "patch", outline: [{ x: -HALF, z: -HALF }, { x: HALF, z: -HALF }, { x: HALF, z: HALF }, { x: -HALF, z: HALF }] },
  }],
});

/** Read how the length of a leg that hangs from a movable hip bounds the way of that hip. */
function read(statement: IAutoMovieStagingStatement, hip: IAutoMovieVector3, nudge: readonly number[] = []): readonly IPoseRow[] {
  const stated: stateBodies.IStated = stateBodies({
    bodies: [{ rig: RIG, place: { position: hip, rotation: { x: 1, y: 0, z: 0, w: 0 } }, values: [
      { of: "joint-1", value: 20 }, { of: "joint-2", value: -45 }, { of: "joint-3", value: 15 },
    ] }, { rig: GROUND_RIG, fixed: true }],
    statements: [statement],
  });
  // A sole slips from where the leg stood upright on it at the begin of the contact, over the origin.
  const upright = stated.pose.bodies.map((one) => (one.body === 0 ? { ...one, root: { ...one.root, position: { x: 0, y: LEG + ANKLE, z: 0 } }, values: new Float64Array(3) } : one));
  const props = askPose(stated, statement.type === "relation"
    ? { second: 0.5, kept: [{ moment: stated.staging.statements[stated.numbers.get("stands")!]!.from, pose: { bodies: upright } }] }
    : {});
  const pose = nudgePose(stated.pose, props.part.unknowns, Array.from({ length: 9 }, (_, unknown) => nudge[unknown] ?? 0));
  return readState(stateProblem(props), pose).rows.flat().filter(({ implied }) => implied === true);
}

describe("The bound that the length of a limb sets to the way of its root", (): void => {
  const place = { x: 0.1, y: 0.02, z: 0.2 } as const;
  /** From the place of the end to the last joint before it, which stands over the turned foot. */
  const ankle: IAutoMovieVector3 = { x: 0, y: ANKLE * AutoMovieGeometryMath.cos(TILT), z: ANKLE * AutoMovieGeometryMath.sin(TILT) };
  const cases: readonly (readonly [name: string, statement: IAutoMovieStagingStatement, joint: IAutoMovieVector3])[] = [
    ["an end with a place and an attitude", wishFrame({
      id: "stands", of: onBody("leg", "tip"), hold: { ...place, turnX: 180 + (TILT * 180) / Math.PI - 360, turnY: 0, turnZ: 0 },
    }), AutoMovieGeometryVector3.add(place, ankle)],
    // A square sole that is turned about one of its sides stands on the other one.
    ["a sole on the ground", {
      type: "relation", id: "stands", meet: "surfaces", during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
      a: onBody("ground", "top"), b: onBody("leg", "sole"),
      hold: { x: { type: "held", value: place.x }, z: { type: "held", value: place.z }, turnX: { type: "held", value: (TILT * 180) / Math.PI }, turnY: { type: "held", value: 0 }, turnZ: { type: "held", value: 0 } },
    }, AutoMovieGeometryVector3.add({ ...place, y: HALF * AutoMovieGeometryMath.sin(TILT) }, ankle)],
  ];

  for (const [name, statement, joint] of cases)
    test(`counts to the last joint before ${name}, and only the root changes it`, (): void => {
      const hip: IAutoMovieVector3 = { x: 0, y: 1.05, z: 0 };
      const [row, ...others] = read(statement, hip);
      assert.equal(others.length, 0);
      const way: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(joint, hip);
      near(row!.value, AutoMovieGeometryVector3.length(way), 1e-9, name);
      near(row!.upper * row!.tolerance, LEG - AutoMovieGeometryVector3.length(way), 1e-9, name);
      near(row!.lower * row!.tolerance, FOLDED - AutoMovieGeometryVector3.length(way), 1e-9, name);
      const step: number = 1e-5;
      // The hip stands in the origin of the root, so no turn of the root moves it.
      const slopes: readonly number[] = [way.x, way.y, way.z].map((part) => -part / AutoMovieGeometryVector3.length(way));
      row!.change.forEach((change, unknown): void => {
        const nudge = (size: number): number => read(statement, hip, Array.from({ length: 9 }, (_, one) => (one === unknown ? size : 0)))[0]!.value;
        const slope: number = (nudge(step) - nudge(-step)) / (2 * step);
        near(slope, slopes[unknown] ?? 0, 1e-6, `${name}, unknown ${unknown}`);
        if (unknown < 3) near(change / slope, row!.change[0]! / slopes[0]!, 1e-4 * Math.abs(row!.change[0]! / slopes[0]!), `${name}, unknown ${unknown}`);
        else near(change, 0, 1e-9, `${name}, unknown ${unknown}`);
      });
    });

  test("is not read where the leg is folded by half and more", (): void => {
    assert.equal(read(cases[0]![1], { x: 0.1, y: 0.5, z: 0.2 }).length, 0);
  });

  test("pushes the root away from a place that is nearer than the folded leg reaches", (): void => {
    const [, statement, joint] = cases[0]!;
    const hip: IAutoMovieVector3 = { x: 0.1, y: 0.18, z: 0.2 };
    const far: number = AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(joint, hip));
    const [row, ...others] = read(statement, hip);
    assert.equal(others.length, 0);
    assert.ok(far < FOLDED);
    near(row!.value, far, 1e-9, "hip to ankle");
    near(row!.lower * row!.tolerance, FOLDED - far, 1e-9, "folded reach");
    near(row!.upper * row!.tolerance, LEG - far, 1e-9, "extended reach");
  });

  test("tests distance before computing derivative columns for the limb root", (): void => {
    const measure = (hip: IAutoMovieVector3): { readonly row: IPoseRow | null; readonly columnReads: number } => {
      const stated: stateBodies.IStated = stateBodies({
        bodies: [{ rig: RIG, place: { position: hip, rotation: { x: 1, y: 0, z: 0, w: 0 } }, values: [
          { of: "joint-1", value: 20 }, { of: "joint-2", value: -45 }, { of: "joint-3", value: 15 },
        ] }, { rig: GROUND_RIG, fixed: true }],
        statements: [cases[0]![1]],
      });
      const problem = stateProblem(askPose(stated));
      const state = readState(problem, stated.pose);
      const [ask] = [...problem.limbs.keys()];
      const limb = problem.lengths.get(ask!)!;
      const own = state.rows.flat().filter((row) => row.ask === ask);
      let columnReads: number = 0;
      const watchedScene = {
        ...state.scene,
        get columnsByBody() {
          ++columnReads;
          return state.scene.columnsByBody;
        },
        get columns() {
          ++columnReads;
          return state.scene.columns;
        },
      };
      const row = reachRow(problem, watchedScene, ask!, limb, own);
      return { row, columnReads };
    };
    const folded = measure({ x: 0.1, y: 0.5, z: 0.2 });
    assert.equal(folded.row, null);
    assert.equal(folded.columnReads, 0, "folded limb skips derivative column sweep");
    const extended = measure({ x: 0, y: 1.05, z: 0 });
    assert.ok(extended.row !== null);
    assert.ok(extended.columnReads > 0, "extended limb computes derivative columns");
  });
});
