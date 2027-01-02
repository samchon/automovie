import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import {
  AutoMoviePhysicsClearancePreparing,
  AutoMoviePhysicsClearanceProof,
} from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsPathLaying } from "../../services/AutoMovieKinematicsPathLaying";
import { admitLinkWindow } from "./admitLinkWindow";

describe("Interval crossing admissibility over moving portals and obstructions (#8813)", (): void => {
  test("an isolated blocked instant splits both clocks even inside an unknown bracket", () => {
    const domain = { start: 0, end: 2 };
    const points = [2, 1, 1].map((start) => ({ start, end: start }));
    const admit = AutoMovieKinematicsPathLaying.admitLink;
    const split = admit({ domain, points, crossingSeconds: 1 });
    assert.deepEqual(split.certainSpans, [{ start: 0, end: 1 }, { start: 1 + Number.EPSILON, end: 2 }]);
    assert.deepEqual(split.windows, [{ start: 0, end: 1 }]);
    const result = admit({ domain, points, crossingSeconds: 1, undecided: [{ start: 0.75, end: 1.25 }] });
    assert.equal(result.verdict, "undecided");
    assert.deepEqual(result.possibleSpans, split.certainSpans);
    assert.deepEqual(result.possibleWindows, split.windows);
    assert.deepEqual(result.certainSpans, [{ start: 0, end: 0.75 }, { start: 1.25, end: 2 }]);
    assert.deepEqual([result.longestCertain, result.longestPossible], [0.75, 1]);
  });

  test("rounding a duration up to one second cannot admit either crossing", () => {
    const domain = { start: 2 ** -54, end: 1 };
    const below = 1 - 2 ** -53;
    assert.equal(domain.end - domain.start, 1);
    const answer = AutoMovieKinematicsPathLaying.admitLink({ domain, crossingSeconds: 1 });
    assert.deepEqual([answer.verdict, answer.windows, answer.possibleWindows], ["refused", [], []]);
    assert.deepEqual([answer.longestCertain, answer.longestPossible], [below, below]);
    assert.deepEqual(AutoMovieKinematicsPathLaying.admitLink({ domain, crossingSeconds: below }).windows, [domain]);
  });

  test("complements Physics continuous clearance breach spans over [0, 4) without static timestamp sampling", (): void => {
    const identity = AutoMovieGeometryQuaternion.identity();
    const sphere = {
      kind: "sphere" as const,
      id: "ball",
      material: "m",
      radius: 0.25,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
    };
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [
        { parent: -1, line: null, solids: [sphere] },
        { parent: -1, line: null, solids: [sphere] },
      ],
    });
    assert.ok(prepared.success);
    const interval = { start: 0, end: 4 };
    // Portal doorway sits at x = 2; a moving barrier sweeps across x = 0 -> 4 over [0, 4] (1 m/s).
    // Two spheres of radius 0.25 m breach clearance 0 m when |x - 2| < 0.5, i.e. t in (1.5, 2.5).
    const proved = AutoMoviePhysicsClearanceProof.prove({
      bodies: prepared.value,
      pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }],
      domain: [{ from: 0, to: 4 }],
      until: "whole",
      most: 1000,
      slack: 0.001,
      resolution: Float64Array.of(0.001),
      place(at, out) {
        const t: number = at[0]!;
        out.set([2, 0, 0, 0, 0, 0, 1], 0);
        out.set([t, 0, 0, 0, 0, 0, 1], 7);
      },
      vary(from, to, out) {
        const dt: number = to[0]! - from[0]!;
        out.set([0, 0, 0], 0);
        out.set([dt, 0, 0], 3);
      },
    });
    assert.ok(proved.success);
    const pairResult = proved.value[0]!;
    assert.equal(pairResult.type, "below");
    const blocked = pairResult.spans.map(({ from, to }) => ({
      start: from[0]!,
      end: to[0]!,
    }));
    assert.equal(blocked.length, 1);

    // A 1.2 s crossing fits in BOTH [0, ~1.5) and (~2.5, 4).
    const fits = admitLinkWindow({ domain: interval, crossingSeconds: 1.2, blocked });
    assert.equal(fits.admitted, true);
    assert.equal(fits.windows.length, 2);
    assert.equal(fits.earliest, 0);
    assert.ok(Math.abs(fits.windows[0]!.end - 1.5) <= 0.01);
    assert.ok(Math.abs(fits.windows[1]!.start - 2.5) <= 0.01);

    // A 1.6 s crossing fits in neither window and is rejected.
    const tooSlow = admitLinkWindow({ domain: interval, crossingSeconds: 1.6, blocked });
    assert.equal(tooSlow.admitted, false);
    assert.deepEqual(tooSlow.windows, []);
    assert.equal(tooSlow.earliest, null);

    // Moving endpoint open window [1.2, 3.6) combined with the breach (1.5, 2.5) leaves only (~2.5, 3.6) for a 0.8 s crossing.
    const movingEndpoint = admitLinkWindow({
      domain: interval,
      crossingSeconds: 0.8,
      open: [{ start: 1.2, end: 3.6 }],
      blocked,
    });
    assert.equal(movingEndpoint.admitted, true);
    assert.equal(movingEndpoint.windows.length, 1);
    assert.ok(Math.abs(movingEndpoint.earliest! - 2.5) <= 0.01);
    assert.equal(movingEndpoint.windows[0]!.end, 3.6);
  });

  test("fails closed on overlapping blocked or undecided intervals and handles unsorted inputs", (): void => {
    const result = admitLinkWindow({
      domain: { start: 0, end: 5 },
      crossingSeconds: 0.5,
      open: [
        { start: 3, end: 5 },
        { start: 0.5, end: 2.5 },
        { start: 2, end: 3.2 },
      ],
      blocked: [
        { start: 3.8, end: 4.6 },
        { start: 1, end: 2.2 },
        { start: 2.0, end: 2.4 },
      ],
    });
    // Merged open: [0.5, 5]; merged blocked: [1, 2.4], [3.8, 4.6].
    // Free: [0.5, 1] (0.5s), [2.4, 3.8] (1.4s), [4.6, 5] (0.4s < 0.5s rejected).
    assert.equal(result.admitted, true);
    assert.equal(result.verdict, "open");
    assert.equal(result.longestCertain, 1.4);
    assert.equal(result.longestPossible, 1.4);
    assert.deepEqual(result.windows, [
      { start: 0.5, end: 1 },
      { start: 2.4, end: 3.8 },
    ]);
    assert.equal(result.earliest, 0.5);
  });

  test("closure bracket [1.9, 2.1] yields open at 1.8, undecided fail-closed at 2.0, and refused at 2.2 through public admitLink (#8813)", (): void => {
    const domain = { start: 0, end: 4 };
    const blocked = [{ start: 2.1, end: 4 }];
    const undecided = [{ start: 1.9, end: 2.1 }];

    // 1.8 s fits inside the certainly open [0, 1.9) span -> open.
    const at18 = AutoMovieKinematicsPathLaying.admitLink({
      domain,
      crossingSeconds: 1.8,
      blocked,
      undecided,
    });
    assert.equal(at18.verdict, "open");
    assert.equal(at18.admitted, true);
    assert.equal(at18.earliest, 0);
    assert.equal(at18.longestCertain, 1.9);
    assert.equal(at18.longestPossible, 2.1);
    assert.deepEqual(at18.bracket, [1.9, 2.1]);
    assert.deepEqual(at18.certainSpans, [{ start: 0, end: 1.9 }]);
    assert.deepEqual(at18.possibleSpans, [{ start: 0, end: 2.1 }]);
    assert.deepEqual(at18.windows, [{ start: 0, end: 1.9 }]);
    assert.deepEqual(at18.possibleWindows, [{ start: 0, end: 2.1 }]);

    // 2.0 s exceeds longestCertain (1.9) but fits inside longestPossible (2.1) -> undecided (fail-closed).
    const at20 = AutoMovieKinematicsPathLaying.admitLink({
      domain,
      crossingSeconds: 2.0,
      blocked,
      undecided,
    });
    assert.equal(at20.verdict, "undecided");
    assert.equal(at20.admitted, false);
    assert.equal(at20.earliest, null);
    assert.equal(at20.longestCertain, 1.9);
    assert.equal(at20.longestPossible, 2.1);
    assert.deepEqual(at20.bracket, [1.9, 2.1]);
    assert.deepEqual(at20.windows, []);
    assert.deepEqual(at20.possibleWindows, [{ start: 0, end: 2.1 }]);

    // 2.2 s exceeds even longestPossible (2.1) -> refused.
    const at22 = AutoMovieKinematicsPathLaying.admitLink({
      domain,
      crossingSeconds: 2.2,
      blocked,
      undecided,
    });
    assert.equal(at22.verdict, "refused");
    assert.equal(at22.admitted, false);
    assert.equal(at22.earliest, null);
    assert.equal(at22.longestCertain, 1.9);
    assert.equal(at22.longestPossible, 2.1);
    assert.deepEqual(at22.bracket, [1.9, 2.1]);
    assert.deepEqual(at22.windows, []);
    assert.deepEqual(at22.possibleWindows, []);

    // Exact inclusive boundary (no excess epsilon): 1.9 admitted, 1.9 + 2^-41 without undecided refused.
    const exact19 = AutoMovieKinematicsPathLaying.admitLink({
      domain,
      crossingSeconds: 1.9,
      blocked: [{ start: 1.9, end: 4 }],
    });
    assert.equal(exact19.verdict, "open");
    assert.equal(exact19.admitted, true);
    assert.equal(exact19.bracket, undefined);
    const excess19 = AutoMovieKinematicsPathLaying.admitLink({
      domain,
      crossingSeconds: 1.9 + 2 ** -41,
      blocked: [{ start: 1.9, end: 4 }],
    });
    assert.equal(excess19.verdict, "refused");
    assert.equal(excess19.admitted, false);
  });

  test("handles two-interruption division, reach/control brackets, and spans without an end (#8813)", (): void => {
    // Two interruptions over [0, 6]: proven [1.5, 2.0] and undecided [3.5, 4.0].
    // Certain spans: [0, 1.5] (1.5s), [2.0, 3.5] (1.5s), [4.0, 6.0] (2.0s) -> longestCertain = 2.0.
    // Possible spans: [0, 1.5] (1.5s), [2.0, 6.0] (4.0s) -> longestPossible = 4.0.
    const twoInterruptions = (crossingSeconds: number) =>
      AutoMovieKinematicsPathLaying.admitLink({
        domain: { start: 0, end: 6 },
        crossingSeconds,
        blocked: [{ start: 1.5, end: 2.0 }],
        undecided: [{ start: 3.5, end: 4.0 }],
      });
    const openAt18 = twoInterruptions(1.8);
    assert.equal(openAt18.verdict, "open");
    assert.equal(openAt18.earliest, 4.0);
    assert.equal(openAt18.longestCertain, 2.0);
    assert.equal(openAt18.longestPossible, 4.0);

    const undecidedAt25 = twoInterruptions(2.5);
    assert.equal(undecidedAt25.verdict, "undecided");
    assert.equal(undecidedAt25.admitted, false);
    assert.deepEqual(undecidedAt25.bracket, [3.5, 4.0]);
    assert.deepEqual(undecidedAt25.possibleWindows, [{ start: 2.0, end: 6.0 }]);

    const refusedAt45 = twoInterruptions(4.5);
    assert.equal(refusedAt45.verdict, "refused");
    assert.equal(refusedAt45.admitted, false);

    // Combined reach/control bracket (possibleOpen extends open) + clearance bracket.
    const combined = AutoMovieKinematicsPathLaying.admitLink({
      domain: { start: 0, end: 5 },
      crossingSeconds: 2.0,
      open: [{ start: 0.5, end: 2.4 }],
      possibleOpen: [{ start: 0.5, end: 2.6 }],
      blocked: [{ start: 3.0, end: 5.0 }],
    });
    assert.equal(combined.verdict, "undecided");
    assert.equal(combined.admitted, false);
    assert.deepEqual(combined.bracket, [2.4, 2.6]);
    assert.ok(Math.abs(combined.longestCertain - 1.9) < 1e-12);
    assert.ok(Math.abs(combined.longestPossible - 2.1) < 1e-12);

    // A span without an end closes the rest of the domain and leaves the time before it alone.
    for (const [kind, over] of [["blocked", "refused"], ["undecided", "undecided"]] as const) {
      const closing = (crossingSeconds: number) => AutoMovieKinematicsPathLaying.admitLink({
        domain: { start: 0, end: 4 },
        crossingSeconds,
        [kind]: [{ start: 2.5, end: Infinity }],
      });
      assert.equal(closing(2.5).verdict, "open");
      assert.deepEqual(closing(2.5).windows, [{ start: 0, end: 2.5 }]);
      assert.equal(closing(3).verdict, over);
      assert.equal(closing(3).admitted, false);
    }
  });
});
