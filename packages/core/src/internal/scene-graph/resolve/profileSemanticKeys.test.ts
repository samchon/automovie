import { AutoMovieCoreResolve } from "../../../resolve/AutoMovieCoreResolve";
import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieChannel,
  IAutoMovieIKDriver,
  IAutoMovieProfile,
} from "@automovie/interface";

import { profileSemanticKeys } from "./profileSemanticKeys";

test("collects the first local reference in each profile field and owns its keys", () => {
  const profile: IAutoMovieProfile = {
    id: "reach",
    name: "Reach",
    limits: [
      { channel: node("hip"), min: null, max: null },
      { channel: pointer("/limits/light"), min: null, max: null },
    ],
    drivers: [
      {
        type: "copy",
        owner: "arm",
        source: "hip",
        translation: true,
        rotation: false,
        scale: false,
        influence: 1,
      },
      {
        type: "aim",
        owner: "head",
        target: "look",
        aimAxis: { x: 0, y: 0, z: 1 },
        upAxis: { x: 0, y: 1, z: 0 },
        worldUp: { x: 0, y: 1, z: 0 },
        influence: 1,
      },
      {
        type: "parent",
        owner: "hand",
        parent: "arm",
        translation: true,
        rotation: false,
        scale: false,
      },
      {
        type: "ik",
        solver: "twoBone",
        chain: ["hand", "wrist"],
        goal: "cup",
        pole: { node: "elbow", angle: 0 },
        iterations: null,
        influence: 1,
      },
      {
        type: "driven",
        output: node("finger"),
        source: pointer("/driver/input"),
      },
      {
        type: "driven",
        output: pointer("/driver/output"),
        source: node("switch"),
      },
    ],
  };
  const expected = [
    "hip", "arm", "head", "look", "hand", "wrist", "cup", "elbow", "finger", "switch",
  ];
  const keys = profileSemanticKeys(profile);
  assert.deepEqual(keys, expected);
  keys.reverse();
  assert.deepEqual(AutoMovieCoreResolve.profileSemanticKeys(profile), expected);
});

test("ignores both missing poles and poles without a node", () => {
  const ik: Omit<IAutoMovieIKDriver, "pole"> = {
    type: "ik",
    solver: "twoBone",
    chain: ["arm", "wrist"],
    goal: "cup",
    iterations: null,
    influence: 1,
  };
  const profile: IAutoMovieProfile = {
    id: "reach",
    name: "Reach",
    limits: [],
    drivers: [
      { ...ik, pole: null },
      { ...ik, pole: { node: null, angle: 90 } },
    ],
  };
  assert.deepEqual(profileSemanticKeys(profile), ["arm", "wrist", "cup"]);
});

function node(node: string): IAutoMovieChannel {
  return { kind: "node", node, path: "translation" };
}

function pointer(pointer: string): IAutoMovieChannel {
  return { kind: "pointer", pointer, valueType: "scalar" };
}
