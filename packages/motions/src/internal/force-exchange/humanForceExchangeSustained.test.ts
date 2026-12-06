import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanForceExchangeSustained } from "./humanForceExchangeSustained";

test("shares a pull's force equally over its grip sites for its window", () => {
  // 90 N over three sites is 30 N each, along the pull's direction.
  const sites = ["sternum", "abdomen", { bone: "rightLowerArm", point: { x: 0, y: 0.1, z: 0 } }] as const;
  const records = humanForceExchangeSustained({
    subject: "uke",
    sites,
    direction: { x: 0, y: 0, z: -1 },
    force: 90,
    start: 0.5,
    end: 1.25,
  });
  assert.deepEqual(
    records,
    sites.map((at) => ({
      kind: "sustained",
      subject: "uke",
      at,
      start: 0.5,
      end: 1.25,
      force: { type: "constant", value: { x: 0, y: 0, z: -30 } },
    })),
  );
});

test("records nothing for a pull with no grip site", () => {
  assert.deepEqual(
    humanForceExchangeSustained({
      subject: "uke",
      sites: [],
      direction: { x: 1, y: 0, z: 0 },
      force: 100,
      start: 0,
      end: 1,
    }),
    [],
  );
});
