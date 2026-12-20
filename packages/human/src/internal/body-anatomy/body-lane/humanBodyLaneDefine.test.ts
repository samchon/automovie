import {
  AutoMovieGeometryConstruction,
  AutoMovieGeometryMeshCrossingQuery,
} from "@automovie/geometry";
import assert from "node:assert/strict";

import type { IAutoMovieConstructionNode, IAutoMovieConstructionRealization } from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanBodyLaw } from "../../../generation/anatomy/AutoMovieHumanBodyLaw";
import { AutoMovieHumanHeadEyeMargin } from "../../../generation/head/eye/AutoMovieHumanHeadEyeMargin";
import { HUMAN_CONSTRUCTION_VIEW_METRES } from "../../construction/construction-view/HUMAN_CONSTRUCTION_VIEW_METRES";
import { F_AVERAGE } from "../../test/people/F_AVERAGE";
import { M_AVERAGE } from "../../test/people/M_AVERAGE";
import { humanBodyLaneDefine } from "./humanBodyLaneDefine";

test("a rejected head attachment stays local to the edited body definition", (): void => {
  const defined: ReturnType<typeof AutoMovieHumanBodyLaw.define> =
    AutoMovieHumanBodyLaw.define(M_AVERAGE.params);
  if (!defined.success) assert.fail(JSON.stringify(defined.errors));
  const { prepared, head, lane } = defined.value;
  const orbital = AutoMovieHumanHeadEyeMargin.prepareBody(defined.value);
  let node = orbital.construction.root;
  while (node.type === "join") node = node.host;
  assert.ok(node.type === "continue");
  assert.equal(node.part, orbital.openings.construction.root);
  assert.equal(orbital.openings.lids.length, 2);
  assert.throws(() => AutoMovieHumanHeadEyeMargin.prepareBody({
    ...defined.value, lane: { ...lane, sourceParts: new Map() },
  }), /different source parts/u);
  const attempt = head.source.attachments.find((entry) => entry.error === null);
  assert.ok(attempt);
  const error: string = "Edited attachment lies outside the parent domain";
  const input = {
    ...prepared.body!,
    preparedTrunk: prepared.trunk!,
    preparedSources: prepared.rawSources,
    head,
  };
  const edited = humanBodyLaneDefine({
    ...input,
    head: {
      ...head,
      source: {
        ...head.source,
        attachments: head.source.attachments.map((entry) =>
          entry === attempt ? { ...entry, attachment: null, error } : entry,
        ),
      },
    },
  });
  assert.ok(edited.success);
  const retry = humanBodyLaneDefine(input);
  assert.ok(retry.success);
  assert.deepEqual(edited.value.diagnostics.filter((d) => d.detail === error), [{
    producer: attempt.name, level: 3, contract: "head attachment", detail: error,
  }]);
  assert.deepEqual(retry.value.diagnostics, lane.diagnostics);
  assert.ok(!lane.diagnostics.some((d) => d.detail === error));
});

test.each([
  ["m-average", M_AVERAGE],
  ["f-average", F_AVERAGE],
])("%s lane joins both arms to the trunk and retains every body seam", (id, person): void => {
  const defined: ReturnType<typeof AutoMovieHumanBodyLaw.define> =
    AutoMovieHumanBodyLaw.define(person.params);
  if (!defined.success) assert.fail(JSON.stringify(defined.errors));
  const lane: typeof defined.value.lane = defined.value.lane;
  if (lane.root === null) assert.fail(JSON.stringify(lane.diagnostics));
  const realized: IAutoMovieConstructionRealization.IWithoutSkin =
    AutoMovieGeometryConstruction.realize(
      { name: "body", root: lane.root },
      {
        chord: lane.limits.gap * HUMAN_CONSTRUCTION_VIEW_METRES,
        skin: false,
        sources: lane.sourceParts,
      },
    );
  if (lane.diagnostics.length || realized.diagnostics.length)
    assert.fail(JSON.stringify({
      id,
      joins: realized.joins.map(({ name }) => name),
      lane: lane.diagnostics,
      core: realized.diagnostics,
    }));
  // The shared seat displaces all three hosts across the leg joins.
  // Every host needs exactly one active net and no detached gluteal mass.
  for (const name of ["trunk", "leg.left", "leg.right"]) {
    const nets = lane.sourceParts.get(name)?.reliefs?.filter((r) => r.name === `seat.${name}`);
    assert.equal(nets?.length, 1, name);
    assert.ok(nets![0]!.heights.some((height) => height !== 0), name);
  }
  for (const side of ["left", "right"]) {
    const arm: string = `arm.${side}`;
    // Inspect the same hand subtree before adding the torso. A closed
    // seam can still fold through itself between adjacent blend rows.
    let branch: IAutoMovieConstructionNode = lane.root;
    while (branch.type === "join" && branch.name !== `blend.${arm}.trunk`)
      branch = branch.host;
    assert.ok(branch.type === "join");
    const hand: IAutoMovieConstructionRealization.IRealization =
      AutoMovieGeometryConstruction.realize(
        { name: arm, root: branch.part },
        {
          chord: lane.limits.gap * HUMAN_CONSTRUCTION_VIEW_METRES,
          skin: true,
          sources: lane.sourceParts,
        },
      );
    assert.deepEqual(hand.diagnostics, []);
    const { positions, indices } = hand.mesh;
    const crossings = AutoMovieGeometryMeshCrossingQuery.prepareSelf({
      positions, indices, normals: null, uvs: null, skin: null,
    })(positions).crossings;
    assert.equal(crossings.length, 0, arm);
    const foot: string = `foot.${side}`;
    const leg: string = `leg.${side}`;
    assert.equal(realized.joins.filter((j) => j.partFace === arm).length, 1);
    for (const [part, host] of [
      [arm, "trunk"], [leg, "trunk"], [leg, foot], [`thumb.${side}`, arm],
      ...["index", "middle", "ring", "little"].map((digit) => [`finger.${side}.${digit}`, arm]),
      ...[1, 2, 3, 4, 5].map((digit) => [`toe.${side}.${digit}`, foot]),
    ]) {
      const name: string = `blend.${part}.${host}`;
      assert.equal(realized.joins.filter((j) =>
        j.name === name && j.partFace === part && j.hostFace === host,
      ).length, 1, name);
    }
    assert.ok(!realized.joins.some((j) => j.partFace === `gluteal.${side}`));
  }
  const incidence: Set<string>[] = realized.body.points.map(() => new Set<string>());
  for (const face of realized.body.faces)
    for (const cycle of [...face.cycles, ...(face.domainLoops ?? [])])
      for (const point of cycle.points) incidence[point]!.add(face.chain);
  for (const { feature } of defined.value.head.source.parts) {
    const name = feature.part.name;
    if (!name.startsWith("auricle.")) {
      assert.ok(realized.joins.some((j) => j.partFace === name), name);
      continue;
    }
    assert.equal(typeof feature.join, "object");
    const band = incidence.filter((faces) => faces.has("band." + name));
    assert.ok(band.some((faces) => faces.has(name)), name + " ear rail");
    assert.ok(band.some((faces) => faces.has("head.mass")), name + " scalp rail");
    assert.ok(band.every((faces) => faces.size >= 2), name + " unshared rail");
  }
  for (const { name, partFace, hostFace } of realized.joins) {
    const shared: Set<string>[] = incidence.filter((faces) => faces.has(name));
    assert.ok(shared.some((faces) => faces.has(partFace)), `${name} part`);
    assert.ok(shared.some((faces) => faces.has(hostFace)), `${name} host`);
    assert.ok(shared.every((faces) => faces.size >= 2), `${name} open rail`);
  }
  assert.ok(incidence.some((faces) => faces.has("trunk") && faces.has(defined.value.head.face)));
});
