import assert from "node:assert/strict";
import { test } from "vitest";

import { openPartFixture } from "../../test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../test/archetypes/requireArchetypeFixture";
import type { IPartMember } from "./IPartMember";
import type { PartPoint } from "./PartPoint";
import { boxSolid } from "./boxSolid";
import { declareMechanismPart } from "./declareMechanismPart";
import { facing } from "./facing";
import { following } from "./following";

/** What the staging may miss a key by, degrees. */
const ANGLE = 0.001;

function turning(at: PartPoint, on: string): IPartMember {
  return {
    on,
    joint: { type: "hinge", at, turn: facing("+x", "+z"), range: "endless" },
    solids: { block: boxSolid("steel", [0.02, 0.02, 0.1], at) },
  };
}

test.each([
  ["alone", "body", []],
  ["with a follower beside it", "body", [following("trail", "lead", -1)]],
  ["with a follower on it", "lead", [following("trail", "lead", -1)]],
] as const)("a key turns a leader %s", (_, on, couplings): void => {
  const ratio: number = couplings.length === 0 ? 0 : -1;
  const fixture = openPartFixture({
    thing: declareMechanismPart({
      members: {
        body: { solids: { block: boxSolid("steel", [0.1, 0.1, 0.1], [0, 0, 0]) } },
        lead: turning([0.1, 0, 0], "body"),
        trail: turning([0.2, 0, 0], on),
      },
      couplings,
    }),
  });
  try {
    const play = requireArchetypeFixture(
      fixture.compiler.parts.stage({
        bodies: { thing: "thing" },
        statements: [
          {
            type: "group",
            id: "turn",
            statements: [
              ...[0, 1, 2].map((second) => ({
                type: "instant" as const,
                id: `at${second}`,
                at: { type: "second" as const, second },
              })),
              {
                type: "keys",
                id: "keys",
                body: "thing",
                pace: { type: "keyed" },
                tolerance: { angle: ANGLE },
                keys: [0, 90, 45].map((value, second) => ({
                  at: { type: "instant" as const, id: `at${second}` },
                  values: [{ of: "lead", value }],
                })),
              },
            ],
          },
        ],
        body: "thing",
        seconds: 2,
        request: { ports: ["base"], controls: ["lead", "trail"] },
      }),
    );
    try {
      for (const [second, angle] of [0, 90, 45].entries()) {
        const { values } = requireArchetypeFixture(play.sample(second));
        const told: string = `${second} s ${JSON.stringify(values)}`;
        assert.ok(Math.abs(values.lead! - angle) <= ANGLE, told);
        assert.ok(Math.abs(values.trail! - ratio * angle) <= ANGLE, told);
      }
    } finally {
      play.close();
    }
  } finally {
    fixture.close();
  }
});
