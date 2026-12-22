import assert from "node:assert/strict";
import LZString from "lz-string";
import type { IAutoMovieIntent } from "@automovie/interface";

import { formatSceneChain } from "../scenes/formatSceneChain";
import { PlaygroundAddress } from "../playground/PlaygroundAddress";
import { PlaygroundChain } from "../playground/package/PlaygroundChain";
import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";

/** The exact untagged cut shapes saved by earlier playground links. */
const LEGACY: readonly unknown[] = [
  { share: 0.5 },
  { event: "impact" },
  { of: "strike", event: "impact", index: 1 },
  {
    proximity: {
      effector: "palmRight",
      target: { kind: "point", at: { x: 0, y: 1, z: 2 }, frame: "world" },
      distance: 0,
    },
  },
];

/** Their canonical tagged forms. */
const CANONICAL: readonly IAutoMovieIntent.IUntil[] = [
  { type: "share", ratio: 0.5 },
  { type: "event", event: "impact" },
  { type: "anchor-event", of: "strike", event: "impact", index: 1 },
  {
    type: "proximity",
    proximity: {
      effector: "palmRight",
      target: { kind: "point", at: { x: 0, y: 1, z: 2 }, frame: "world" },
      distance: 0,
    },
  },
];

/**
 * Check that tagged cuts round-trip on version 3, untagged or malformed cuts
 * are refused, displayed scene code calls the SDK with tagged cuts, and
 * required action parameters are checked before reaching typed templates.
 */
export function checkPlaygroundScheduleCuts(): void {
  for (const [index, cut] of CANONICAL.entries()) {
    const source = saved(3, cut);
    const decoded = PlaygroundAddress.decode(hash(source))!;
    const action = decoded.performers[0]!.actions[0]!;
    assert.deepEqual(action.until, cut);
    assert.equal(decoded.seed, "cut-seed");
    assert.equal(decoded.version, 3);
    assert.deepEqual(action.params, { marker: "preserved", hold: 2 });
    assert.deepEqual(
      PlaygroundAddress.decode(
        PlaygroundAddress.encode(source as IPlaygroundComposition),
      )!.performers[0]!.actions[0]!.until,
      cut,
    );
    if (index === 0) {
      assert.deepEqual(action.over?.[0]?.until, CANONICAL[1]);
      assert.deepEqual(action.over?.[0]?.params, { hold: 1 });
    }
  }

  for (const version of [1, 2] as const)
    assert.throws(() => PlaygroundAddress.decode(hash(saved(version, CANONICAL[0]))));

  for (const invalid of [
    ...LEGACY,
    { share: 0.5, event: "impact" },
    { type: "share", share: 0.5, event: "impact" },
    { type: "unknown", value: 1 },
  ])
    assert.throws(() => PlaygroundAddress.decode(hash(saved(3, invalid))));

  const composition: IPlaygroundComposition =
    PlaygroundAddress.decode(hash(saved(3, CANONICAL[0])))!;
  const code = formatSceneChain(composition, {
    rows: {},
    mutuals: [],
    frames: [],
    formats: [],
  });
  assert.match(code, /\.until\(\{\s*type: "share",\s*ratio: 0\.5\s*\}\)/);

  checkActionParameters();
}

/** Refuse malformed saved action parameters in the playback binder. */
function checkActionParameters(): void {
  const origin = { x: 0, y: 0, z: 0 };
  const invalid: readonly IInvalidSavedAction[] = [
    { action: { name: "closeStrike", params: { technique: "horizontalElbow" } }, field: "at" },
    { action: { name: "footStrike", params: { technique: "side" } }, field: "at" },
    { action: { name: "crabWalk", params: {} }, field: "to" },
    { action: { name: "crabWalk", params: { to: { x: 0, z: 0 } } }, field: "to" },
    { action: { name: "kiss", params: { partner: "someone" } }, field: "region" },
    { action: { name: "pour", params: { source: "jug", target: "cup" } }, field: "timing" },
    { action: { name: "stageProp", params: { prop: "fixture" } }, field: "beat" },
    {
      action: {
        name: "assistedTransferBody",
        params: {
          to: { prop: "destination", point: "seat" },
          clasp: origin,
          role: "helped",
          partner: "helper",
        },
      },
      field: "from",
    },
  ];
  for (const { action, field } of invalid) {
    const result = bindSaved(action);
    assert(!result.success);
    const finding = result.errors.find(({ path }) => path === `params.${field}`);
    assert.equal(finding?.location?.subject, "actor");
    assert.deepEqual(result.value.get("actor")?.actions, []);
  }

  assert(bindSaved({ name: "crabWalk", params: { to: origin, count: 1, lower: 1, cycle: 1.2, lift: 0.04 } }).success);
  const guardGlove = { fist: { type: "site", site: "chin" } };
  const gloves = {
    left: { lead: guardGlove, rear: guardGlove },
    right: { lead: guardGlove, rear: guardGlove },
  };
  assert(bindSaved({
    name: "footStrike",
    params: { technique: "side", at: { kind: "none" }, body: { type: "entered", props: {} } },
  }).success);
  assert(bindSaved({ name: "stageProp", params: { beat: "linked", prop: "fixture" } }).success);
  assert(bindSaved({
    name: "jab",
    params: { at: { kind: "none" }, gloves, body: { type: "entered", props: {} } },
  }).success);
  const missing = bindSaved({ name: "unknownAction", params: {} });
  assert(!missing.success);
  assert.deepEqual(missing.value.get("actor")?.actions, []);
  const [finding] = missing.errors;
  assert(finding?.domain === "constraint");
  assert.equal(finding.path, "action.name");
  assert.equal(finding.value, "unknownAction");
  assert.equal(finding.location?.subject, "actor");
  assert.equal(finding.location?.act, "unknownAction");
}

interface IInvalidSavedAction {
  action: IPlaygroundComposition.IAction;
  field: string;
}

/** Resolve a saved action through the same chain builder the playground calls. */
function bindSaved(action: IPlaygroundComposition.IAction): ReturnType<typeof PlaygroundChain.build> {
  return PlaygroundChain.build(
    PlaygroundAddress.decode(hash(saved(3, undefined, action)))!,
  );
}

/** A composition payload with a cut and an overlaid cut. */
function saved(
  version: number,
  until: unknown,
  action: IPlaygroundComposition.IAction = {
    name: "stand",
    params: { hold: 2, marker: "preserved" },
  },
): unknown {
  return {
    version,
    seed: "cut-seed",
    performers: [
      {
        subject: "actor",
        body: "m1",
        x: 0,
        z: 0,
        yaw: 0,
        proficiency: "trained",
        actions: [
          {
            ...action,
            until,
            ...(typeof until === "object" && until !== null && "ratio" in until
              ? {
                  over: [
                    { name: "stand", params: { hold: 1 }, until: CANONICAL[1] },
                  ],
                }
              : {}),
          },
        ],
      },
    ],
    mutuals: [],
  };
}

/** Compress a saved payload without routing through the canonical writer. */
function hash(value: unknown): string {
  return `#c=${LZString.compressToEncodedURIComponent(JSON.stringify(value))}`;
}
