import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { nclose } from "../../../../../test/src/features/internal/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieEngineQuaternion as Quaternion } from "../../math/AutoMovieEngineQuaternion";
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
    const bent = Quaternion.multiply(a, b);
    const upper = Quaternion.rotateVector(bent, offset);
    const lower = Quaternion.rotateVector(Quaternion.multiply(bent, c), offset);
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
    // Three initial frames, then only two angle probes and three finished
    // transforms per pass. Rebuilding previous forward poses adds nine reads.
    assert.ok(used <= 23, `first constrained request used ${used} child transforms`);
    assert.ok(transforms <= 23, `repeated request used ${transforms} child transforms`);
  });
});
