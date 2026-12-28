import { nclose } from "@automovie/config";
import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieResolvedRig, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { LOOPED_EXCAVATOR_RIG } from "../test/LOOPED_EXCAVATOR_RIG";

type Turns = readonly [boom: number, stick: number, bucket: number];

/** The boom's turn that levels the line from its foot to the bucket, the stick stretched. */
const LEVEL_LINE: number = 7.213;
const STRETCHED: Turns = [LEVEL_LINE, -21.5, 21.5 - LEVEL_LINE];

function admitted(): IAutoMovieResolvedRig {
  const result = AutoMovieKinematicsRigAdmission.admit({ rig: LOOPED_EXCAVATOR_RIG });
  assert.ok(result.success);
  return result.value;
}

interface IStand {
  readonly link: (id: string) => IAutoMovieVector3;
  readonly site: (id: string) => IAutoMovieVector3;
  readonly mass: AutoMovieKinematicsTreeSweep.IMass;
}

/** Places of links and sites while three joints have given turns and all others rest. */
function stand(rig: IAutoMovieResolvedRig, [boom, stick, bucket]: Turns): IStand {
  const turns: Readonly<Record<string, number>> = { boom, stick, bucket };
  const swept = AutoMovieKinematicsTreeSweep.sweep({
    rig,
    pose: {
      body: 0,
      root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      values: Float64Array.from(rig.coordinates.map((coordinate) => turns[coordinate.of] ?? coordinate.rest)),
      velocity: null,
      rates: null,
    },
    want: { mass: true },
  });
  assert.ok(swept.success);
  const { frames, mass } = swept.value;
  const link = (id: string): IAutoMovieRigidTransform => {
    const offset: number = 7 * rig.links.findIndex((one) => one.id === id);
    const at = (index: number): number => frames[offset + index]!;
    return { position: { x: at(0), y: at(1), z: at(2) }, rotation: { x: at(3), y: at(4), z: at(5), w: at(6) } };
  };
  const site = (id: string): IAutoMovieVector3 => {
    const on = rig.rig.sites!.find((one) => one.id === id)!.on;
    assert.ok(on.type === "link");
    return AutoMovieGeometryRigidTransform.prepareCompose(link(on.id))(on.frame).position;
  };
  return { link: (id: string): IAutoMovieVector3 => link(id).position, site, mass: mass! };
}

const between = (a: IAutoMovieVector3, b: IAutoMovieVector3): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

describe("A machine with loops as a rig", (): void => {
  test("is admitted with all its links, coordinates and mass", (): void => {
    const rig: IAutoMovieResolvedRig = admitted();
    assert.equal(rig.links.length, 17);
    assert.equal(rig.coordinates.length, 16);
    assert.equal(rig.couplings.length, 6);
    assert.equal(rig.mass, 21_657);
  });

  test("reaches what the maker publishes", (): void => {
    const rig: IAutoMovieResolvedRig = admitted();
    const edge = (turns: Turns): IAutoMovieVector3 => stand(rig, turns).site("edge");
    assert.ok(nclose(edge(STRETCHED).z, 9.993, 0.01));
    // The stretched arm swings down about its foot until the teeth touch the ground.
    const foot: number = stand(rig, STRETCHED).link("boom").y;
    const down: number = (Math.asin(foot / edge(STRETCHED).z) * 180) / Math.PI;
    const touching: IAutoMovieVector3 = edge([LEVEL_LINE - down, STRETCHED[1], STRETCHED[2]]);
    assert.ok(nclose(touching.y, 0, 0.01));
    assert.ok(nclose(touching.z, 9.829, 0.01));
    assert.ok(nclose(edge([-46.8, -43.2, 0]).y, -6.781, 0.01));
    assert.ok(nclose(edge([55.5, -21.5, 28.5]).y, 9.488, 0.01));
  });

  test("keeps the place of its tool at rest", (): void => {
    const { position } = LOOPED_EXCAVATOR_RIG.ends!.find((end) => end.id === "tool")!.rest;
    assert.ok(between(stand(admitted(), [20, -80, -60]).site("edge"), position) < 0.001);
  });

  test("closes each loop at both ends of the stroke", (): void => {
    const rig: IAutoMovieResolvedRig = admitted();
    const boom = (turn: number): number => {
      const placed = stand(rig, [turn, -80, -60]);
      return between(placed.link("boomBarrel"), placed.site("boomPin")) - 1.871;
    };
    assert.ok(nclose(boom(-46.8), 0, 0.005) && nclose(boom(55.5), 1.235, 0.005));
    const stick = (turn: number): number => {
      const placed = stand(rig, [20, turn, -60]);
      return between(placed.link("stickBarrel"), placed.site("stickEar")) - 2.085;
    };
    assert.ok(nclose(stick(-21.5), 0, 0.005) && nclose(stick(-148.2), 1.54, 0.005));
  });

  test("closes the linkage of the bucket at both ends of the stroke", (): void => {
    const rig: IAutoMovieResolvedRig = admitted();
    const slide = (turn: number): number => {
      const placed = stand(rig, [20, -80, turn]);
      const pivot: IAutoMovieVector3 = placed.link("rocker");
      const ear: IAutoMovieVector3 = placed.site("bucketEar");
      // The tip lies where the circles of rocker and coupler cross, on the side of the rod.
      const apart: number = between(pivot, ear);
      const along: number = (0.58 * 0.58 - 0.498 * 0.498 + apart * apart) / (2 * apart);
      const aside: number = Math.sqrt(0.58 * 0.58 - along * along);
      const y: number = (ear.y - pivot.y) / apart;
      const z: number = (ear.z - pivot.z) / apart;
      const tip: IAutoMovieVector3 = { x: 0, y: pivot.y + along * y + aside * z, z: pivot.z + along * z - aside * y };
      return between(placed.link("bucketBarrel"), tip) - 1.774;
    };
    assert.ok(nclose(slide(28.5), 0, 0.005) && nclose(slide(-146.5), 1.065, 0.005));
  });

  test("stands over its tracks at full reach", (): void => {
    const { mass, centre } = stand(admitted(), STRETCHED).mass;
    assert.ok(nclose(mass, 21_657, 1));
    assert.ok(nclose(centre.z, 0.385, 0.001));
  });
});
