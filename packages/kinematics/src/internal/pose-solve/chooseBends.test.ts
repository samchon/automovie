import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";
import { chooseBends } from "./chooseBends";
import { isBeyondRoot } from "./isBeyondRoot";
import { readState } from "./readState";
import { stateProblem } from "./stateProblem";

test("chooseBends indexes held frames once instead of rescanning asks per rig end", (): void => {
  const makeRig = (chains: number): IAutoMovieRig => {
    const base = drawChain("base", [{ length: 0.4 }, { length: 0.4 }]);
    const links = [base.links[0]!];
    const joints = [];
    const sites = [];
    for (let index: number = 0; index < chains; ++index) {
      const upper = `u${index}`;
      const lower = `l${index}`;
      links.push({ ...base.links[1]!, id: upper }, { ...base.links[2]!, id: lower });
      joints.push(
        {
          id: upper,
          parent: base.links[0]!.id,
          child: upper,
          frame: { position: { x: index * 0.1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          motion: { type: "axes" as const, axes: [{ id: "x", motion: "turn" as const, direction: { x: 1, y: 0, z: 0 }, rest: 0, range: { least: -120, most: 120 } }] },
        },
        {
          id: lower,
          parent: upper,
          child: lower,
          frame: { position: { x: 0, y: 0.4, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          motion: { type: "axes" as const, axes: [{ id: "x", motion: "turn" as const, direction: { x: 1, y: 0, z: 0 }, rest: 0, range: { least: -120, most: 120 } }] },
        },
      );
      sites.push({
        id: `tip${index}`,
        material: "steel",
        surface: { type: "point" as const },
        on: { type: "link" as const, id: lower, frame: { position: { x: 0, y: 0.4, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      });
    }
    return { ...base, id: `multi-${chains}`, links, joints, sites };
  };
  const measure = (chains: number): number => {
    const stated = stateBodies({
      bodies: [{ rig: makeRig(chains), fixed: true }],
      statements: [wishFrame({ id: "hold0", of: onBody(`multi-${chains}`, "tip0"), hold: { x: 0, y: 0.5, z: 0.2 } })],
    });
    const problem = stateProblem(askPose(stated));
    let frameReads: number = 0;
    const wrappedAsks = [...problem.ground.asks.values()].map((list) =>
      list.map((ask) =>
        ask.type === "hold"
          ? {
              ...ask,
              get a() {
                ++frameReads;
                return ask.a;
              },
              get b() {
                ++frameReads;
                return ask.b;
              },
            }
          : ask,
      ),
    );
    chooseBends(problem.bodies, problem.freedoms, wrappedAsks, -1);
    return frameReads;
  };
  // Each hold ask's frames are read once regardless of how many ends exist on the rig.
  assert.equal(measure(4), measure(8));
});

test("isBeyondRoot identifies a root pinned in all six directions with an out-of-reach limb", (): void => {
  const stated = stateBodies({
    bodies: [{ rig: drawChain("leg", [{ length: 0.45 }, { length: 0.425 }]), fixed: false }],
    statements: [
      wishFrame({ id: "root", of: onBody("leg"), hold: { x: 0, y: 0, z: 0, turnX: 0, turnY: 0, turnZ: 0 } }),
      wishFrame({ id: "far", of: onBody("leg", "tip"), hold: { x: 0, y: 1.5, z: 0, turnX: 0, turnY: 0, turnZ: 0 } }),
    ],
  });
  const problem = stateProblem(askPose(stated));
  const state = readState(problem, stated.pose);
  assert.equal(isBeyondRoot(problem, state), true);

  const near = (hold: Parameters<typeof wishFrame>[0]["hold"]): boolean => {
    const nearStated = stateBodies({
      bodies: [{ rig: drawChain("leg", [{ length: 0.45 }, { length: 0.425 }]), fixed: false }],
      statements: [
        wishFrame({ id: "root", of: onBody("leg"), hold: { x: 0, y: 0, z: 0, turnX: 0, turnY: 0, turnZ: 0 } }),
        wishFrame({ id: "near", of: onBody("leg", "tip"), hold }),
      ],
    });
    const nearProblem = stateProblem(askPose(nearStated));
    return isBeyondRoot(nearProblem, readState(nearProblem, nearStated.pose));
  };
  // With the attitude of the tip open the knee may fold, so the place is within reach.
  assert.equal(near({ x: 0, y: 0.5, z: 0 }), false);
  // With the attitude held the lower leg stands upright below the tip, so the knee would be 0.075 m from the hip,
  // while the thigh holds it at 0.45 m. The place is too near.
  assert.equal(near({ x: 0, y: 0.5, z: 0, turnX: 0, turnY: 0, turnZ: 0 }), true);
});
