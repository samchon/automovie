import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentTopology,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import type { IGarmentRing } from "./IGarmentRing";
import { frameGarmentPart } from "./frameGarmentPart";
import { placeGarment } from "./placeGarment";

const RING: IGarmentRing = {
  points: [{ x: 0.3, y: 1.2, z: 0.1 }],
  line: [{ x: 0.25, y: 1.25, z: -0.05 }],
  radius: 0.08,
  nearest: () => ({ distance: 0.08, level: 0, inside: 0 }),
  frame: () => ({
    origin: { x: 0.25, y: 1.25, z: -0.05 },
    side: { x: 0, y: 0, z: 1 },
    along: { x: 1, y: 0, z: 0 },
    front: { x: 0, y: 1, z: 0 },
  }),
};

function buildTopology(
  panelIds: readonly string[],
  verticesPerPanel: number,
): Pick<IAutoMovieGarmentTopology, "flat" | "panels"> {
  const flat: { readonly x: number; readonly y: number }[] = [];
  const panels: string[] = [];
  for (let p: number = 0; p < panelIds.length; ++p) {
    const id: string = panelIds[p]!;
    for (let v: number = 0; v < verticesPerPanel; ++v) {
      flat.push({ x: -0.2 + 0.03 * v + 0.01 * p, y: 0.05 * v - 0.1 });
      panels.push(id);
    }
  }
  return { flat, panels };
}

/** Turn one point of a panel about its pivot by the three stated angles, with every angle read anew. */
function stand(
  { pivot, translation, turn }: IAutoMovieGarmentCut.IPlacement, x: number, y: number,
): readonly [number, number, number] {
  const read = (degrees: number): readonly [number, number] => {
    const angle: number = (degrees * Math.PI) / 180;
    return [sinBinary64(angle), cosBinary64(angle)];
  };
  const [[sy, cy], [sp, cp], [sr, cr]] = [read(turn.y), read(turn.x ?? 0), read(turn.z)];
  const [dx, dy]: [number, number] = [x - pivot.x, y - pivot.y];
  const [across, out]: [number, number] = [dx * cy, -dx * sy];
  const up: number = dy * cp - out * sp;
  return [
    translation.x + across * cr - up * sr,
    translation.y + across * sr + up * cr,
    translation.z + dy * sp + out * cp,
  ];
}

test("a panel placed once stands at the same bits as each of its points placed alone, in the garment and in a part", (): void => {
  const placements: IAutoMovieGarmentCut["placements"] = {
    front: {
      pivot: { x: 0.05, y: -0.02 },
      translation: { x: 0.1, y: 0.9, z: 0.15 },
      turn: { x: 12.5, y: 25, z: -7.5 },
    },
    sleeve: {
      pivot: { x: 0, y: 0 },
      translation: { x: -0.04, y: 0.02, z: 0.08 },
      turn: { y: 40, z: 15 },
      around: "arm",
      within: true,
    },
  };
  const topology = buildTopology(["front", "sleeve"], 12);
  const at: IAutoMovieVector3 = { x: 0.2, y: 0.1, z: -0.3 };
  const left: IAutoMovieVector3 = { x: 0.6, y: 0, z: 0.8 };
  const rings: ReadonlyMap<string, IGarmentRing> = new Map([["arm", RING]]);
  const actual: Float64Array = placeGarment(topology, placements, at, left, rings);

  const own: IGarmentRing.IFrame = {
    origin: at,
    side: left,
    along: { x: 0, y: 1, z: 0 },
    front: { x: -left.z, y: 0, z: left.x },
  };
  const partFrame: IGarmentRing.IFrame = frameGarmentPart(RING);
  for (let i: number = 0; i < topology.flat.length; ++i) {
    const { x, y } = topology.flat[i]!;
    const id: string = topology.panels[i]!;
    const frame: IGarmentRing.IFrame = id === "sleeve" ? partFrame : own;
    const [aside, up, before] = stand(placements[id]!, x, y);
    const ex: number = frame.origin.x + aside * frame.side.x + up * frame.along.x + before * frame.front.x;
    const ey: number = frame.origin.y + aside * frame.side.y + up * frame.along.y + before * frame.front.y;
    const ez: number = frame.origin.z + aside * frame.side.z + up * frame.along.z + before * frame.front.z;
    assert.ok(Object.is(actual[3 * i], ex), `x mismatch at vertex ${i}`);
    assert.ok(Object.is(actual[3 * i + 1], ey), `y mismatch at vertex ${i}`);
    assert.ok(Object.is(actual[3 * i + 2], ez), `z mismatch at vertex ${i}`);
  }
});

test("placeGarment reads placement turns O(P) invariant from N to 2N vertices with +1 panel control", (): void => {
  let turnReads: number = 0;
  function makePlacement(
    yaw: number,
    pitch: number,
    roll: number,
  ): IAutoMovieGarmentCut.IPlacement {
    const turn = { x: pitch, y: yaw, z: roll };
    return {
      pivot: { x: 0.01, y: 0.02 },
      translation: { x: 0.1, y: 0.2, z: 0.3 },
      get turn(): IAutoMovieGarmentCut.IPlacement["turn"] {
        ++turnReads;
        return turn;
      },
    };
  }
  const at: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const left: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

  // P = 2 panels, N = 20 vertices (10 per panel).
  const twoPanels: IAutoMovieGarmentCut["placements"] = {
    front: makePlacement(15, 5, -3),
    back: makePlacement(180, 0, 2),
  };
  turnReads = 0;
  placeGarment(buildTopology(["front", "back"], 10), twoPanels, at, left);
  assert.equal(turnReads, 2);

  // P = 2 panels, 2N = 40 vertices (20 per panel): turn reads stay strictly O(P).
  turnReads = 0;
  placeGarment(buildTopology(["front", "back"], 20), twoPanels, at, left);
  assert.equal(turnReads, 2);

  // Positive control: P + 1 = 3 panels increases turn reads by +1.
  const threePanels: IAutoMovieGarmentCut["placements"] = {
    ...twoPanels,
    collar: makePlacement(30, 10, 5),
  };
  turnReads = 0;
  placeGarment(buildTopology(["front", "back", "collar"], 10), threePanels, at, left);
  assert.equal(turnReads, 3);
});
