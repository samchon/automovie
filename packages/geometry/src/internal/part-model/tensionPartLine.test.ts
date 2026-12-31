import assert from "node:assert/strict";
import { test } from "vitest";

import { facing, identity } from "../rigid-transforms/transform";
import type { IPartLineSpec } from "./IPartLineSpec";
import { tensionPartLine } from "./tensionPartLine";

const radius = 0.0005;
const arm = 0.4;
const offset = 0.1;
const travel = 0.24;

function fixture(sign: number, rise: number, flexible: boolean, reverse: boolean, distance = travel) {
  const normal = { x: sign, y: 0, z: 0 };
  const frames = new Map([
    ["slide", facing({ x: 0, y: 0, z: rise }, { x: 0, y: 0, z: 1 })],
    ["root", facing({ x: 0, y: sign * offset, z: 0 }, normal)],
    ["pin", facing({ x: 0, y: sign * (offset + arm / 2), z: 0 }, normal)],
    ["end", { ...identity(), translation: { x: 0, y: sign * (offset + arm), z: rise } }],
  ]);
  const anchor = (link: string) => ({ link, portFrame: identity(), occurrence: [link] });
  const line: IPartLineSpec = {
    partId: "thread", path: [], radius, section: null, length: null, matter: null,
    from: anchor(reverse ? "end" : "slide"), to: anchor(reverse ? "slide" : "end"),
  };
  type Link = Parameters<typeof tensionPartLine>[3] extends ReadonlyMap<string, infer T> ? T : never;
  const links = new Map<string, Link>([
    ["slide", { parent: "base", joint: { kind: "slide", home: 0, range: [0, distance] } }],
    ["root", { parent: "base", joint: { kind: "hinge", home: 0, range: [-90, 90] } }],
    ["pin", { parent: "root", joint: { kind: "hinge", home: 0, range: [-10, 10] } }],
    ["end", { parent: flexible ? "pin" : "root" }],
  ]);
  const couplings: Parameters<typeof tensionPartLine>[5] = [{
    type: "table", id: "flex", leader: { of: "slide" }, follower: { of: "pin" },
    rows: [{ leader: 0, follower: 0 }, { leader: travel / 2, follower: 2 }, { leader: travel, follower: 8 }],
  }];
  return { line, links, frames, couplings };
}

test("a translating end keeps the rigid or articulated span taut throughout every table interval", () => {
  for (const sign of [1, -1])
    for (const reverse of [true, false])
      for (const [rise, flex] of [[0, false], [0.12, false], [0, true]] as const) {
        const { line, links, frames, couplings } = fixture(sign, rise, flex, reverse);
        const table = tensionPartLine(line, "slide", "root", links, frames, couplings);
        assert.deepEqual(table.leader, { of: "slide" });
        assert.deepEqual(table.follower, { of: "root" });
        assert.deepEqual(table.rows[0], { leader: 0, follower: 0 });
        assert.equal(table.rows.at(-1)!.leader, travel);
        if (flex) assert.ok(table.rows.some(({ leader }) => leader === travel / 2));
        for (let i = 1; i < table.rows.length; ++i) {
          const a = table.rows[i - 1]!;
          const b = table.rows[i]!;
          assert.ok(a.leader < b.leader);
          for (let j = 0; j <= 8; ++j) {
            const t = j / 8;
            const way = a.leader + t * (b.leader - a.leader);
            const turn = (a.follower + t * (b.follower - a.follower)) * Math.PI / 180;
            const share = way / travel;
            const bend = flex ? (share < 0.5 ? 4 * share : 12 * share - 4) * Math.PI / 180 : 0;
            const y = offset + arm / 2 * (Math.cos(turn) + Math.cos(turn + bend)) - rise * Math.sin(turn + bend);
            const z = arm / 2 * (Math.sin(turn) + Math.sin(turn + bend)) + rise * Math.cos(turn + bend);
            assert.ok(Math.abs(Math.hypot(y, rise + way - z) - (offset + arm)) <= radius);
          }
        }
      }
});

test("the hinge of a taut span follows its exact turn, out of a dead centre as from a bent rest", () => {
  const L = offset + arm;
  for (const sign of [1, -1])
    for (const rise of [0, 0.12]) {
      const { line, links, frames, couplings } = fixture(sign, rise, false, false);
      const { rows } = tensionPartLine(line, "slide", "root", links, frames, couplings);
      /** The law of cosines over the arm, the way to the slide and the line, whose rest is straight at no rise. */
      const exact = (way: number): number => {
        const [a, d] = [Math.hypot(arm, rise), Math.hypot(offset, rise + way)];
        const between = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - L * L) / (2 * a * d))));
        return Math.atan2(rise + way, -offset) - Math.atan2(rise, arm) - between;
      };
      // Even places, and others that close in on the rest.
      const ways = [
        ...Array.from({ length: 2001 }, (_, i) => travel * i / 2000), ...Array.from({ length: 40 }, (_, i) => travel * 2 ** -i),
      ];
      let i = 0;
      for (const way of ways.sort((a, b) => a - b)) {
        while (i + 2 < rows.length && rows[i + 1]!.leader < way) ++i;
        const [low, high] = [rows[i]!, rows[i + 1]!];
        const told = low.follower + (high.follower - low.follower) * (way - low.leader) / (high.leader - low.leader);
        assert.ok(Math.abs(told * Math.PI / 180 - exact(way)) <= 0.005, `${sign} ${rise} at ${way}: ${told}`);
      }
      // The whole turn is far wider than what a row may miss.
      assert.ok(exact(travel) > 0.1);
    }
});

test("a taut span refuses an unreachable end, an unbound pin and an incorrect resting length", () => {
  const { line, links, frames, couplings } = fixture(1, 0, true, false, 2);
  assert.throws(() => tensionPartLine(line, "slide", "root", links, frames, couplings), /cannot reach/);
  assert.throws(() => tensionPartLine(line, "slide", "root", links, frames, []), /intermediate/);
  assert.throws(() => tensionPartLine({ ...line, length: 0.2 }, "slide", "root", links, frames, couplings), /resting/);
  assert.throws(() => tensionPartLine(line, undefined, "root", links, frames, couplings), /local joins/);
});
