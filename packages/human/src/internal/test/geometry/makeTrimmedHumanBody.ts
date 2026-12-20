import assert from "node:assert/strict";

import { AutoMovieGeometrySolidChain } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionChartPoint,
  IAutoMovieConstructionJoin,
  IAutoMovieConstructionNode,
  IAutoMovieHumanBodyTree,
  IAutoMovieLoftChain,
  IAutoMovieLoftContract,
  IAutoMovieSolidSurface,
  IAutoMovieVector3,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanBodyTreeRealize } from "../../body-anatomy/body-tree/humanBodyTreeRealize";
import { makeCylinderPart } from "./makeCylinderPart";

/** Intersect perpendicular cylinders, then cut the actual transition surface. */
export function makeTrimmedHumanBody(shift: number): IAutoMovieHumanBodyTree.IOutput {
  const beam: IAutoMovieViewPart = makeCylinderPart(
    "beam", [shift - 100, 0, 0], [shift + 100, 0, 0], [0, 0, 1],
    30, [0, 25, 50, 75, 100, 125, 150, 175, 200],
  );
  const post: IAutoMovieViewPart = makeCylinderPart(
    "post", [shift, 0, 0], [shift, 0, 80], [0, 1, 0],
    15, [0, 10, 20, 30, 40, 50, 60, 70, 80],
  );
  const joint: IAutoMovieConstructionJoin = {
    type: "join", kind: "merge", name: "blend",
    host: { type: "source", name: beam.name, source: "beam" },
    part: { type: "source", name: post.name, source: "post" },
    seed: {
      type: "point", partFace: post.name, hostFace: beam.name,
      part: { station: 0.031, phase: Math.PI / 2 },
      host: { station: 0.115, phase: 0.01 },
    },
    parameter: { type: "phase" },
    partWidth: { type: "chord", value: 0.005 },
    hostWidth: { type: "chord", value: 0.005 },
    continuity: "G2", count: 48, rows: 4, tolerance: 1e-12, grazing: 0.05,
  };
  function realize(root: IAutoMovieConstructionNode): IAutoMovieHumanBodyTree.IOutput {
    const diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [];
    const publication: IAutoMovieHumanBodyTree.IOutput = humanBodyTreeRealize(
      "body", root, { gap: 1, count: 48, tolerance: 1e-9, grazing: 0.05 },
      diagnostics, new Map([[beam.name, beam], [post.name, post]]),
    );
    assert.deepEqual(diagnostics, []);
    return publication;
  }
  const uncut: IAutoMovieHumanBodyTree.IOutput = realize(joint);
  const chain: IAutoMovieLoftChain | undefined =
    uncut.chains.find((c: IAutoMovieLoftChain): boolean => c.name === "blend");
  assert.ok(chain);
  const surface: ReturnType<typeof AutoMovieGeometrySolidChain.surface> =
    AutoMovieGeometrySolidChain.surface(chain);
  assert.ok(surface.success);
  const guesses: IAutoMovieConstructionChartPoint[] = [
    { station: 0.003, phase: 1 },
    { station: 0.004, phase: 1.08 },
    { station: 0.005, phase: 1 },
    { station: 0.004, phase: 0.92 },
  ];
  const landmarks: IAutoMovieVector3[] = guesses.map(
    (g: IAutoMovieConstructionChartPoint): IAutoMovieVector3 => {
      const jet: ReturnType<IAutoMovieSolidSurface["jet"]> =
        surface.value.jet(g.station * 1000, g.phase);
      assert.ok(jet.success);
      const [x, y, z]: AutoMovieVector3Tuple = jet.value.p;
      return { x: x / 1000, y: y / 1000, z: z / 1000 };
    },
  );
  return realize({ type: "trim", name: "port", face: "blend", host: joint, guesses, landmarks });
}
