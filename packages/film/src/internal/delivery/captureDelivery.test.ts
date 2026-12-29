import assert from "node:assert/strict";
import type {
  IAutoMovieFilmDeliveryCapture,
  IAutoMovieFilmDeliveryGeneration,
  IAutoMovieFilmView,
} from "@automovie/interface";
import { describe, test } from "vitest";

import type { IDeliveryMatch } from "./IDeliveryMatch";
import { captureDelivery } from "./captureDelivery";

function createMinimalView(): IAutoMovieFilmView {
  return {
    shotId: "s",
    shotSecond: 0,
    camera: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    projection: {
      fovDegrees: 45,
      near: 0.1,
      far: 100,
      aspect: 16 / 9,
      focalLengthMillimeters: 50,
    },
    draws: [],
    lighting: null,
    staged: {
      motion: {
        staging: "st",
        interval: { start: 0, end: 1 },
        gravity: { x: 0, y: -9.81, z: 0 },
        bodies: [],
        orders: [],
        relations: [],
      },
      sample: {
        second: 0,
        side: "right",
        bodies: [],
      },
    },
  } as unknown as IAutoMovieFilmView;
}

function makeMatch(entryId: string, source: boolean): IDeliveryMatch {
  const span: IDeliveryMatch["span"] = {
    entryId,
    shotId: `shot-${entryId}`,
    startFrame: 0,
    endFrame: 2,
    source: source ? { start: 0, end: 1 / 24 } : null,
  } as unknown as IDeliveryMatch["span"];
  const view = createMinimalView();
  return {
    span,
    start: 0,
    end: 1 / 24,
    rate: { numerator: 24, denominator: 1 },
    read: () => ({ success: true, value: view }),
  } as unknown as IDeliveryMatch;
}

describe("captureDelivery (#8594)", (): void => {
  test("indexes spatial influence documents once across N and 2N matched spans and updates on edited requests", (): void => {
    const request: IAutoMovieFilmDeliveryGeneration["request"] = {
      id: "req",
      channels: ["camera"],
      limits: { samples: 10_000 },
      tolerance: { position: 1e-3, angle: 1e-3, fov: 1e-3 },
    } as unknown as IAutoMovieFilmDeliveryGeneration["request"];

    function measure(matchCount: number, influenceCount: number, spatialDoc: string): {
      documentReads: number;
      takeCount: number;
    } {
      let documentReads: number = 0;
      const influences = Array.from({ length: influenceCount }, (_, i) => {
        const doc = i === influenceCount - 1 ? spatialDoc : `other-${i}`;
        return {
          get document(): string {
            ++documentReads;
            return doc;
          },
        };
      }) as unknown as NonNullable<IAutoMovieFilmDeliveryGeneration["influences"]>;

      const matches: IDeliveryMatch[] = Array.from({ length: matchCount }, (_, i) =>
        makeMatch(`doc-${i}`, true),
      );
      const writer: IAutoMovieFilmDeliveryCapture.IWriter = {
        write: () => ({ key: "k", bytes: 0 }),
      } as unknown as IAutoMovieFilmDeliveryCapture.IWriter;

      const res = captureDelivery(matches, { request, influences }, writer);
      assert.ok(res.success);
      return { documentReads, takeCount: res.value.takes.length };
    }

    const nRun = measure(8, 20, "doc-7");
    const twoNRun = measure(16, 20, "doc-15");
    assert.equal(nRun.takeCount, 8);
    assert.equal(twoNRun.takeCount, 16);
    // Influence documents are read exactly once per influence (20), NOT matchCount * influenceCount (160 / 320).
    assert.equal(nRun.documentReads, 20);
    assert.equal(twoNRun.documentReads, 20);

    // Edited request with different influence membership reflects the new document cleanly.
    const edited = measure(8, 5, "doc-3");
    assert.equal(edited.documentReads, 5);
  });
});
