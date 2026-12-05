import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../test/src/support/unit";
import { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { placeXpbdBody } from "./placeXpbdBody";
import { readXpbdBodyNextRotation } from "./readXpbdBodyNextRotation";
import { readXpbdBodyNextTranslation } from "./readXpbdBodyNextTranslation";
import { readXpbdBodyTranslation } from "./readXpbdBodyTranslation";
import { setXpbdBodyDynamic } from "./setXpbdBodyDynamic";
import { setXpbdBodyMass } from "./setXpbdBodyMass";
import { setXpbdBodyNextRotation } from "./setXpbdBodyNextRotation";
import { setXpbdBodyNextTranslation } from "./setXpbdBodyNextTranslation";
import { setXpbdBodyRotation } from "./setXpbdBodyRotation";
import { setXpbdBodyTranslation } from "./setXpbdBodyTranslation";

describe("XPBD body pose", () => {
  it("keeps the frame origin while moving both centres to the new mass offset", () => {
    const body: AutoMovieEngineXpbdBody = new AutoMovieEngineXpbdBody(
      0,
      true,
      ORIGIN,
      CYCLE,
    );
    const offset: IAutoMovieVector3 = { x: 2, y: 3, z: 4 };
    setXpbdBodyMass(body, 2, offset, { x: 2, y: 4, z: 8 }, IDENTITY);
    assert.deepEqual(readXpbdBodyTranslation(body), ORIGIN);
    assert.deepEqual(body.center, { x: 14, y: 22, z: 33 });
    assert.deepEqual(body.previousCenter, { x: 14, y: 22, z: 33 });
    assert.notEqual(body.previousCenter, body.center);
    assert.notEqual(body.centerOfMass, offset);

    placeXpbdBody(body, { x: 5, y: 6, z: 7 }, IDENTITY);
    assert.deepEqual(body.center, { x: 7, y: 9, z: 11 });
    assert.deepEqual(body.previousCenter, { x: 14, y: 22, z: 33 });
    setXpbdBodyTranslation(body, { x: 1, y: 4, z: 7 });
    setXpbdBodyRotation(body, CYCLE);
    assert.deepEqual(body.center, { x: 5, y: 6, z: 10 });
    assert.deepEqual(body.previousCenter, { x: 5, y: 6, z: 10 });
    assert.deepEqual(body.previousOrientation, CYCLE);
  });

  it("sets one pending component while retaining and owning the other", () => {
    const body: AutoMovieEngineXpbdBody = new AutoMovieEngineXpbdBody(
      0,
      false,
      ORIGIN,
      CYCLE,
    );
    const next: IAutoMovieVector3 = { x: 1, y: 4, z: 7 };
    assert.deepEqual(readXpbdBodyNextTranslation(body), ORIGIN);
    assert.deepEqual(readXpbdBodyNextRotation(body), CYCLE);
    setXpbdBodyNextTranslation(body, next);
    assert.deepEqual(readXpbdBodyNextRotation(body), CYCLE);
    setXpbdBodyNextRotation(body, IDENTITY);
    const read: IAutoMovieVector3 = readXpbdBodyNextTranslation(body);
    read.x = 89;
    next.x = 90;
    assert.deepEqual(readXpbdBodyNextTranslation(body), { x: 1, y: 4, z: 7 });
    assert.deepEqual(readXpbdBodyNextRotation(body), IDENTITY);
  });

  it("notifies once after a mobility change and clears pending pose after notification", () => {
    const body: AutoMovieEngineXpbdBody = new AutoMovieEngineXpbdBody(
      0,
      false,
      ORIGIN,
      CYCLE,
    );
    setXpbdBodyNextTranslation(body, { x: 1, y: 4, z: 7 });
    let notifications: number = 0;
    body.onDynamicChange(function (this: AutoMovieEngineXpbdBody): void {
      assert.equal(this, body);
      assert.equal(this.dynamic, true);
      assert.deepEqual(this.next?.position, { x: 1, y: 4, z: 7 });
      notifications++;
    });
    setXpbdBodyDynamic(body, true);
    setXpbdBodyDynamic(body, true);
    assert.equal(body.next, undefined);
    assert.equal(notifications, 1);
  });
});

const ORIGIN: IAutoMovieVector3 = { x: 10, y: 20, z: 30 };
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const CYCLE: IAutoMovieQuaternion = { x: 0.5, y: 0.5, z: 0.5, w: 0.5 };
