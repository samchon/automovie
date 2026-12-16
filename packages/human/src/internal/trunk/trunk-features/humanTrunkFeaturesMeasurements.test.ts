import { nclose } from "@automovie/config";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanTrunkColumn,
  IAutoMovieHumanTrunkFeature,
  IAutoMovieHumanTrunkFeatures,
  IAutoMovieHumanTrunkKey,
  IAutoMovieHumanTrunkSection,
  IAutoMovieLoftContract,
  IAutoMovieLoftRelief,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanGlutealFrameCreate } from "../gluteal-frame/humanGlutealFrameCreate";
import { humanTrunkPathsPoint } from "../trunk-paths/humanTrunkPathsPoint";
import { humanTrunkFeaturesBreastDome } from "./humanTrunkFeaturesBreastDome";
import { humanTrunkFeaturesBreasts } from "./humanTrunkFeaturesBreasts";
import { humanTrunkFeaturesGlutealDome } from "./humanTrunkFeaturesGlutealDome";
import { humanTrunkFeaturesGuarded } from "./humanTrunkFeaturesGuarded";

// Concentric round sections. No anatomical fixture or recovered control net.
function column(width: number): IAutoMovieHumanTrunkColumn.IColumn {
  const section = (y: number): IAutoMovieHumanTrunkSection => ({
    width, y, middle: 0, front: width, back: -width,
    squareFront: 2, squareBack: 2, anterior: 0.9,
    foldBack: (): AutoMovieVector3Tuple => [0, 0, 0],
    foldFront: (): AutoMovieVector3Tuple => [0, 0, 0],
  });
  return { at: section, keys: [0, 500].map((y: number): IAutoMovieHumanTrunkKey => section(y)) };
}

const sites: IAutoMovieHumanTrunkFeatures.ISites = {
  crotch: 0, buttock: 80, iliocristale: 86, omphalion: 160, waist: 195,
  fold: 250, bust: 300, axilla: 400, furrowFrom: 120, bustSpan: 174,
  projection: 21, buttockProjection: 12, span: 500, neck: 500,
};

test("the measured chord joins the two projected bust points as the wall changes", (): void => {
  for (const radius of [100, 140]) {
    const col: IAutoMovieHumanTrunkColumn.IColumn = column(radius);
    for (const projection of [0, 21, 36]) {
      const input: IAutoMovieHumanTrunkFeatures.ISites = { ...sites, projection };
      const dome: IAutoMovieHumanTrunkFeature = humanTrunkFeaturesBreastDome(col, input);
      let seat: number = NaN;
      const nets: IAutoMovieLoftRelief[] = humanTrunkFeaturesBreasts(col, input, (z: number): void => {
        seat = z;
      });
      assert.ok(nclose(seat, dome.frame.origin[2], 1e-9));
      const point: AutoMovieVector3Tuple = humanTrunkPathsPoint(
        col.at(sites.bust), nets, seat, "front",
      );
      // The other side is reflected, so the lateral distance is twice z.
      assert.ok(nclose(2 * point[2], sites.bustSpan, 1e-7));
      const [x, y, z] = dome.frame.origin;
      assert.ok(nclose(Math.hypot(point[0] - x, point[1] - y, point[2] - z), projection, 1e-7));
    }
  }
});

test("unreachable landmarks leave the base and a named diagnostic", (): void => {
  for (const invalid of [{ projection: -1 }, { projection: NaN }, { fold: sites.bust }])
    assert.throws((): void => {
      humanTrunkFeaturesBreasts(column(100), { ...sites, ...invalid });
    }, /bust-to-fold/i);
  for (const bustSpan of [0, 400, Infinity]) {
    const diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [];
    const nets: IAutoMovieLoftRelief[] = humanTrunkFeaturesGuarded(
      "trunk.breast", 3, diagnostics,
      (): IAutoMovieLoftRelief[] => humanTrunkFeaturesBreasts(column(100), { ...sites, bustSpan }),
    );
    assert.equal(nets.length, 0);
    assert.equal(diagnostics.length, 1);
    assert.equal(diagnostics[0]!.producer, "trunk.breast");
    assert.match(diagnostics[0]!.detail, /bust span/i);
  }
});

test("the pelvic footprint ends at the iliocristale and the frame ignores curve speed", (): void => {
  const col: IAutoMovieHumanTrunkColumn.IColumn = column(120);
  const dome: IAutoMovieHumanTrunkFeature = humanTrunkFeaturesGlutealDome(col, sites);
  assert.ok(nclose(dome.reach.v[1], 6, 1e-12));
  assert.throws((): void => {
    humanTrunkFeaturesGlutealDome(col, { ...sites, iliocristale: sites.buttock });
  }, /iliocristale/i);
  const apex: AutoMovieVector3Tuple = [-100, 200, 50];
  const a = humanGlutealFrameCreate({ apex, tangent: [-3, -4] });
  const b = humanGlutealFrameCreate({ apex, tangent: [-300, -400] });
  for (const [i, component] of a.axis.entries())
    assert.ok(nclose(component, b.axis[i]!, 1e-13));
  for (const speed of [0, Infinity, NaN])
    assert.throws((): void => {
      humanGlutealFrameCreate({ apex, tangent: [speed, 0] });
    }, /tangent/i);
});
