import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieCompiledModel,
  IAutoMovieEntity,
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { prepareEntity } from "../entity-preparation/prepareEntity";
import { compileModelDeclaration } from "./compileModelDeclaration";

const BARREL: number = 0.0518;
const BACK: number = 0.2492;
const TRUNK: number = 0.2631;
const TRACK: number = 0.0352;
const RUMP: number = 0.047;
const RADII = [0.0195, 0.0135, 0.0098, 0.0127] as const;

interface ILimb {
  id: string;
  fore: boolean;
  x: number;
  z: number;
  lengths: readonly number[];
  angles: readonly number[];
}

const LIMBS: readonly ILimb[] = [true, false].flatMap((fore) =>
  [1, -1].map((side) => ({
    id: `${side > 0 ? "left" : "right"}${fore ? "Fore" : "Hind"}`,
    fore,
    x: side * TRACK,
    z: ((fore ? 1 : -1) * TRUNK) / 2,
    lengths: fore
      ? [0.1039, 0.1007, 0.032, 0.018]
      : [0.1127, 0.1165, 0.043, 0.018],
    angles: fore ? [-31.134, 18.731, -10, 8] : [38, -38, 13, 8],
  })),
);

const TORSO = {
  type: "oval",
  across: BARREL,
  along: BARREL,
  sides: 32,
  latitudes: 4,
  start: BARREL,
  end: BARREL,
} as const;

function bones({ id }: ILimb): string[] {
  return [0, 1, 2, 3].map((k) => `${id}${k}`);
}

/** The low side of a limb's flat end. */
function sole(limb: ILimb): IAutoMovieModelAnchor & { part: string } {
  return { part: bones(limb)[3]!, align: { y: "max", z: "max" } };
}

/** Above and behind the hip joints, on the median plane. */
function behind(rise: number, distance: number): IAutoMovieModelAnchor {
  return {
    part: "leftHind0",
    align: { y: "min" },
    axes: "model",
    offset: { x: -TRACK, y: rise, z: -distance },
  };
}

/** The far end of a bar that leaves `from` at a pitch above the front. */
function reach(
  from: IAutoMovieModelAnchor,
  length: number,
  pitch: number,
): IAutoMovieModelAnchor {
  return {
    ...from,
    axes: "model",
    turn: { x: 90 - pitch },
    reach: { y: length },
  };
}

/** Four bars from the uppermost joint down, hung so that the sole stands. */
function declareLimb(limb: ILimb): IAutoMovieModelElement[] {
  return bones(limb).map((id, k, all) => {
    const from: IAutoMovieModelAnchor =
      k === 0
        ? { part: null, offset: { x: limb.x, z: limb.z }, stands: sole(limb) }
        : { part: all[k - 1]!, align: { y: "max" } };
    return {
      id,
      opacity: 0,
      shape: {
        type: "strut",
        radius: RADII[k]!,
        round: k < 3,
        from,
        to: {
          ...from,
          axes: "model",
          turn: { x: -limb.angles[k]! },
          reach: { y: -limb.lengths[k]! },
        },
      },
    };
  });
}

/** A cat of the size that Poradowski et al. 2024 measured, under one coat. */
function declareCat(): IAutoMovieModelDeclaration {
  const loin: IAutoMovieModelAnchor = {
    part: null,
    offset: { y: BACK - BARREL, z: -TRUNK / 2 },
  };
  const poll: IAutoMovieModelAnchor = { part: "neck", align: { y: "max" } };
  const nape: IAutoMovieModelAnchor = {
    part: null,
    offset: { y: BACK - 0.0244, z: TRUNK / 2 },
  };
  const dock: IAutoMovieModelAnchor = behind(0.0285, RUMP + 0.0285);
  const ball = (
    id: string,
    rides: string | null,
  ): IAutoMovieModelJoint => ({
    id,
    kind: "ball",
    at: { part: id, align: { y: "min" } },
    lateral: { x: 1, y: 0, z: 0 },
    carries: [id],
    rides,
  });
  return {
    name: "cat",
    dimensions: {
      family: "cat",
      values: {},
      choices: {},
      bands: {},
      figures: {},
      units: {},
    },
    parts: [
      {
        id: "trunk",
        opacity: 0,
        shape: {
          ...TORSO,
          from: loin,
          to: { part: null, offset: { ...loin.offset, z: TRUNK / 2 } },
        },
      },
      {
        id: "hindquarters",
        opacity: 0,
        shape: { ...TORSO, from: loin, to: behind(0, RUMP) },
      },
      {
        id: "neck",
        opacity: 0,
        shape: {
          type: "strut",
          radius: 0.035,
          from: nape,
          to: reach(nape, 0.07, 32),
        },
      },
      {
        id: "head",
        shape: {
          type: "strut",
          radius: 0.0367,
          round: true,
          from: poll,
          to: reach(poll, 0.0525, -12),
        },
      },
      {
        id: "tail",
        shape: {
          type: "strut",
          radius: 0.0108,
          round: true,
          from: dock,
          to: reach(dock, 0.2738, -160),
        },
      },
      ...["leftEar", "rightEar"].map((id) => ({
        id,
        shape: { type: "box", width: 0.029, height: 0.04, depth: 0.006 } as const,
      })),
      ...LIMBS.flatMap(declareLimb),
      {
        id: "coat",
        shape: {
          type: "skin",
          tubes: [
            {
              type: "chain",
              sides: 32,
              latitudes: 4,
              start: BARREL,
              end: BARREL,
              bars: ["hindquarters", "trunk"].map((part) => ({
                part,
                across: BARREL,
                along: BARREL,
              })),
              joints: [
                { across: BARREL, along: BARREL, reach: 0.4 * RUMP, steps: 2 },
              ],
            },
            {
              type: "chain",
              sides: 16,
              latitudes: 4,
              start: 0.035,
              bars: [{ part: "neck", across: 0.035, along: 0.035 }],
              before: { part: "trunk", reach: 0.028, steps: 2 },
              after: { part: "head", reach: 0.028, steps: 2 },
            },
            ...LIMBS.map((limb) => ({
              type: "chain" as const,
              sides: 16,
              bars: bones(limb).map((part, k) => ({
                part,
                across: RADII[k]!,
                along: RADII[k]!,
              })),
              joints: [0, 1, 2].map((k) => ({
                across: Math.max(RADII[k]!, RADII[k + 1]!),
                along: Math.max(RADII[k]!, RADII[k + 1]!),
                reach: Math.min(RADII[k]!, RADII[k + 1]!),
                steps: 2,
              })),
              before: {
                part: limb.fore ? "trunk" : "hindquarters",
                reach: RADII[0],
                steps: 2,
                within: {
                  part: limb.fore ? "trunk" : "hindquarters",
                  depth: RADII[0],
                },
              },
            })),
          ],
        },
      },
    ],
    connections: [1, -1].map((side) => ({
      parent: {
        part: "head",
        align: { y: "min" },
        axes: "model",
        offset: { x: side * 0.0155, y: 0.0155 },
        facing: { out: { x: side * 0.25, y: 1, z: 0.06 } },
      },
      child: { part: side > 0 ? "leftEar" : "rightEar", align: { y: "min" } },
    })),
    joints: [
      ball("hindquarters", null),
      ball("neck", null),
      ball("head", "neck"),
      ball("leftEar", "head"),
      ball("rightEar", "head"),
      ball("tail", "hindquarters"),
      ...LIMBS.flatMap((limb) =>
        bones(limb).map((id, k, all) =>
          ball(id, k > 0 ? all[k - 1]! : limb.fore ? null : "hindquarters"),
        ),
      ),
    ],
    entity: {
      root: "trunk",
      effectors: [
        ...LIMBS.map((limb) => ({
          id: limb.id,
          kind: "paw" as const,
          at: {
            ...sole(limb),
            axes: "model" as const,
            facing: {
              out: { x: 0, y: -1, z: 0 },
              along: { x: -1, y: 0, z: 0 },
            },
          },
          chain: bones(limb),
        })),
        {
          id: "haunches",
          kind: "pelvis",
          at: {
            part: "hindquarters",
            touch: {
              about: {
                part: "leftFore0",
                align: { y: "min" },
                axes: "model",
                turn: { y: 180 },
              },
            },
          },
          chain: ["hindquarters"],
        },
      ],
    },
    physics: { mass: 4.5, material: "skin" },
  };
}

function compile(): IAutoMovieCompiledModel {
  const result = compileModelDeclaration(declareCat());
  if (!result.success)
    assert.fail(
      result.errors.map(({ axis, reason }) => `${axis}: ${reason}`).join("\n"),
    );
  return result.value.model;
}

function rest({ entity }: IAutoMovieCompiledModel): IAutoMovieEntity.IPosed {
  return prepareEntity(entity!).pose({
    root: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    links: {},
    travels: {},
  });
}

describe("compileModelDeclaration of a four-legged animal", () => {
  it("stands on all four soles, the left ones mirroring the right", () => {
    const { effectors, links } = rest(compile());
    for (const { id, x, z } of LIMBS) {
      assert.ok(nclose(effectors[id]!.position.y, 0, 1e-9), id);
      assert.ok(nclose(links[`${id}0`]!.position.x, x, 1e-9), id);
      assert.ok(nclose(links[`${id}0`]!.position.z, z, 1e-9), id);
    }
    for (const pair of ["Fore", "Hind"]) {
      const { x, y, z } = effectors[`left${pair}`]!.position;
      assert.ok(
        vclose(effectors[`right${pair}`]!.position, { x: -x, y, z }, 1e-9),
      );
    }
  });

  it("covers the body with one coat that stands on the floor", () => {
    const { geometry } = compile().parts.find(({ id }) => id === "coat")!;
    assert.ok(geometry.type === "mesh");
    const heights: number[] = geometry.mesh.positions.filter(
      (_, i) => i % 3 === 1,
    );
    assert.ok(nclose(Math.min(...heights), 0, 1e-6), `${Math.min(...heights)}`);
    assert.ok(Math.max(...heights) >= BACK - 1e-6);
  });

  it("weighs what it states, the two sides alike", () => {
    const { properties, masses } = compile();
    assert.ok(nclose(properties!.mass, 4.5, 1e-9));
    assert.ok(nclose(properties!.centerOfMass.x, 0, 1e-9));
    assert.ok(nclose(masses["leftFore0"]!, masses["rightFore0"]!, 1e-9));
  });

  it("sits on the rear of its hindquarters, below the back", () => {
    const { x, y, z } = rest(compile()).effectors["haunches"]!.position;
    assert.ok(Math.abs(x) <= BARREL);
    assert.ok(y > 0 && y < BACK - BARREL);
    assert.ok(z < -TRUNK / 2);
  });

  it("has no sit contact where it cannot come down to sit, if that is allowed", () => {
    const { entity, ...cat } = declareCat();
    const sit = (optional?: true) =>
      compileModelDeclaration({
        ...cat,
        entity: {
          ...entity!,
          effectors: entity!.effectors.map((effector) =>
            effector.at.touch === undefined
              ? effector
              : {
                  ...effector,
                  ...(optional && { optional }),
                  at: {
                    ...effector.at,
                    touch: { ...effector.at.touch, most: 1 },
                  },
                },
          ),
        },
      });
    assert.equal(sit().success, false);
    const result = sit(true);
    assert.ok(result.success);
    assert.deepEqual(
      result.value.model.entity!.effectors.map(({ id }) => id),
      LIMBS.map(({ id }) => id),
    );
  });
});
