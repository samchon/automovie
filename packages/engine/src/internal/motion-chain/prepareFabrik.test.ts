import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { multiply } from "../rotation/quaternion/multiply";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { ILink } from "./ILink";
import { prepareFabrik } from "./prepareFabrik";
import { prepareLink } from "./prepareLink";
import { prepareReacher } from "./prepareReacher";
import { prepareSegments } from "./prepareSegments";

const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const identity: IAutoMovieQuaternion = { ...origin, w: 1 };
const parent: IAutoMovieRigidTransform = { position: origin, rotation: identity };
const offset: IAutoMovieVector3 = { x: 0, y: -0.45, z: 0 };
const target: IAutoMovieVector3 = { x: 0.5, y: -0.45, z: 0.1 };

describe("prepareFabrik", () => {
  test("keeps the prior forward chain for each pass without carrying it across requests", () => {
    let transforms = 0;
    const links = [origin, origin, offset].map((position, i): ILink => {
      const link = prepareLink({
        link: String(i),
        rest: { position, rotation: identity },
        limit: { type: "cone", swing: 10, twist: { min: -180, max: 180 } },
      });
      return {
        ...link,
        child: (parentFrame, rotation): IAutoMovieRigidTransform => {
          ++transforms;
          return link.child(parentFrame, rotation);
        },
      };
    });
    const reacher = prepareReacher(links, prepareSegments(links, offset));
    const solve = prepareFabrik(reacher, { iterations: 4, tolerance: 1e-10 });
    const begun = [identity, identity, identity];
    const first = solve({ parent, target }, begun);
    const used = transforms;
    const previousResidual = 0.5279758071980211;
    assert.ok(nclose(first.residual, previousResidual, 1e-12));
    const [a, b, c] = first.rotations;
    assert.ok(a && b && c);
    const bent = multiply(a, b);
    const upper = rotateVector(bent, offset);
    const lower = rotateVector(multiply(bent, c), offset);
    assert.ok(
      nclose(
        first.residual,
        Math.hypot(upper.x + lower.x - target.x, upper.y + lower.y - target.y, upper.z + lower.z - target.z),
        1e-12,
      ),
    );
    const cosineOfSwing = Math.cos((10 * Math.PI) / 180);
    for (const { x, z } of first.rotations)
      assert.ok(1 - 2 * (x * x + z * z) >= cosineOfSwing - 1e-12);

    transforms = 0;
    const missed = solve({ parent, target: { x: 0, y: -2, z: 0 } }, begun);
    assert.deepEqual(missed.rotations, begun);
    assert.ok(nclose(missed.residual, 1.1, 1e-12));
    assert.equal(transforms, 3);

    transforms = 0;
    assert.deepEqual(solve({ parent, target }, begun), first);
    // Three initial frames, then two provisional placements (the zero-length
    // root segment takes none) and three finished frames in each of the four
    // passes. Rebuilding each later pass's origins from its rotations would
    // add three more per pass, nine in all (#4725).
    const expected = 3 + 4 * (2 + 3);
    assert.equal(used, expected);
    assert.equal(transforms, expected);
  });
});
