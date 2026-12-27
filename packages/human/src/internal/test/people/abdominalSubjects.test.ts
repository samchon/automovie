import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_CAPTURE_ADULT_AGE } from "../../../executable/capture/HUMAN_CAPTURE_ADULT_AGE";
import { HUMAN_CAPTURE_PEOPLE } from "../../../executable/capture/HUMAN_CAPTURE_PEOPLE";
import { HUMAN_CAPTURE_STANCES } from "../../../executable/capture/HUMAN_CAPTURE_STANCES";
import type { IHumanCaptureSkinHost } from "../../../executable/capture/IHumanCaptureSkinHost";
import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { prepareHumanCaptureStance } from "../../../executable/capture/prepareHumanCaptureStance";
import type { AutoMovieHumanPreparedSkin } from "../../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { PREPARED_SKIN_PRODUCER } from "../../skin-rig/archive/PREPARED_SKIN_PRODUCER";
import { createHumanClinicalRig } from "../skin-rig/createHumanClinicalRig";
import { subjects } from "./abdominalSubjects";

test("the abdominal survey changes arm angles without moving either seated leg", (): void => {
  const stand = prepareHumanCaptureStance(createHumanClinicalRig({
    leftUpperLeg: { flexion: [-10, 100], abduction: [-25, 41], twist: [-22, 27] },
    rightUpperLeg: { flexion: [-20, 120], abduction: [-18, 32], twist: [-40, 34] },
    leftLowerLeg: { flexion: [0, 140] }, rightLowerLeg: { flexion: [0, 150] },
    leftUpperArm: { flexion: [-30, 120] }, rightUpperArm: { flexion: [-32, 135] },
  }));
  const poses = subjects.bends()[0]!.poses;
  const legs = poses[2];
  assert.ok(legs && typeof legs !== "string");
  const seated = stand(HUMAN_CAPTURE_STANCES.seated);
  const fixed = stand(legs.stance);
  assert.ok(seated.length > fixed.length);
  assert.deepEqual(fixed, seated.filter(({ coordinate }) => coordinate.of.endsWith("Leg")));
  const square = stand(HUMAN_CAPTURE_STANCES["hips-bent-square"]);
  assert.deepEqual(square, fixed.filter(({ coordinate }) => coordinate.axis === "flexion"));
  assert.ok(fixed.length > square.length);
  assert.equal(poses[4], "seated-thighs-together");
});

test("the pose and layer comparisons offer all four pairs on adults alone", (): void => {
  const offered = subjects();
  function inspect(name: string, included: boolean): void {
    for (const suffix of [
      ".edges@pose-matrix", ".abdomen@pose-matrix", ".abdomen@survey",
      ...["8-6", "8-28", "14-6", "14-28"].flatMap((pair) => [
        `.layers-${pair}.trunk`, `.layers-${pair}@mannequin`, `.layers-${pair}@survey`,
      ]),
    ]) assert.equal(Object.hasOwn(offered, name + suffix), included, name + suffix);
  }
  for (const [name, { parameters }] of Object.entries(HUMAN_CAST))
    inspect(name, (parameters.body.ageYears ?? 0) >= HUMAN_CAPTURE_ADULT_AGE);
  inspect("f1", true);
  inspect("f1-finished", false);
});

test("layer surveys send the same waist and the matching mannequin archive to the host", async (): Promise<void> => {
  // Let the real loader hash and serialize each spec. Stop before preparation.
  const store = `/__automovie/archive/${PREPARED_SKIN_PRODUCER}`;
  const lookups: string[] = [];
  const requests: { identity: string; spec: AutoMovieHumanPreparedSkin.IPrepareSpec }[] = [];
  const page: IHumanCaptureSkinHost = {
    location: { hostname: "127.0.0.1" },
    async fetch(url: string, init?: RequestInit): Promise<Response> {
      if (init?.method !== "POST") {
        lookups.push(url);
        return new Response(null, { status: 204 });
      }
      assert.equal(url, `${store}/prepare`);
      assert.equal(typeof init.body, "string");
      requests.push(JSON.parse(String(init.body)));
      throw new Error("end of capture request");
    },
  };
  const offered = subjects.onPage(page);
  async function read(name: string) {
    const count = requests.length;
    await assert.rejects(offered[name]!.create(), /end of capture request/u);
    assert.equal(requests.length, count + 1);
    assert.equal(lookups.length, count + 1);
    const request = requests[count]!;
    assert.equal(lookups[count], `${store}/${request.identity.slice(7)}`);
    return request;
  }
  const original = await read("f1.abdomen@survey");
  const { parameters } = original.spec;
  assert.equal(parameters.appearance, undefined);
  assert.equal(parameters.pigmentation, undefined);
  assert.equal(original.spec.contact, true);
  assert.deepEqual(parameters.body, HUMAN_CAPTURE_PEOPLE.f1!.parameters.body);
  const identities = new Set([original.identity]);
  for (const muscle of [8, 14]) for (const fat of [6, 28]) {
    const id = `f1.layers-${muscle}-${fat}`;
    const changed = await read(`${id}@survey`);
    assert.deepEqual(changed, await read(`${id}@mannequin`));
    assert.deepEqual(changed.spec, {
      ...original.spec,
      parameters: { ...parameters, body: { ...parameters.body, anatomy: {
        ...parameters.body.anatomy, rectusAbdominisThickness: muscle, abdominalSubcutaneousFatThickness: fat,
      } } },
    });
    identities.add(changed.identity);
  }
  assert.equal(identities.size, 5);
  assert.deepEqual(await read("f1.abdomen@pose-matrix"), original);
  const portrait = await read("caio.layers-14-28@survey");
  assert.equal(portrait.spec.parameters.appearance, undefined);
  assert.equal(portrait.spec.parameters.pigmentation, undefined);
  assert.deepEqual(portrait.spec.parameters.body.anatomy, {
    ...HUMAN_CAST.caio!.parameters.body.anatomy,
    rectusAbdominisThickness: 14, abdominalSubcutaneousFatThickness: 28,
  });
});
