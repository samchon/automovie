import {
  AutoMovieEngineEntity,
  AutoMovieEngineProduction,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEntityReader,
  IAutoMovieRigidTransform,
  IAutoMovieSoftBodyResolvedAnchor,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { qclose } from "../../../../test/src/features/internal/qclose";
import { vclose } from "../../../../test/src/features/internal/vclose";
import {
  ClothCapsuleExchangeFixture,
} from "../../../../test/src/support/motions/entity/internal/ClothCapsuleExchangeFixture";

type IExchange = ClothCapsuleExchangeFixture.IExchange;
type IPlan = ClothCapsuleExchangeFixture.IPlan;
const { fixture, poles, prepare, refuses }: typeof ClothCapsuleExchangeFixture = ClothCapsuleExchangeFixture;

/**
 * Show a clear capsule's continuous fixed-axis turn on the film frame grid.
 *
 * Scenarios:
 * 1. A negative full revolution per step has equal stored orientations.
 *    A film frame between the keys shows the complete mounted capsule frame
 *    and its turn around an off-center translating center of mass.
 * 2. Reordered reads preserve the held cloth, key poses and endpoint holds.
 *    A rounded film span advances the prepared phase by its solver fraction.
 * 3. Clear keys alone cannot admit a sweep through the held cloth. Requesting
 *    fixed-axis playback without a rotation also gives a located refusal.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the film grid, off-center pivot, rounded step, held keys and playback refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the placed entity link, mounted capsule frame and poles at real film frame times, together with their cloth samples, through the public motion and Engine readers.
 * @evidence contracts/development/testing.md#independent-expectations At frame 67 on a 16 fps film, one quarter of the -2 pi step turns -90 degrees about +Y. Pole offsets -5/8 and 3/8 m in Z from the moving center become 5/8 and -3/8 m in X. The second rounded interval's fraction is one third of a quarter turn added to its stored quarter turn. The refused sweep puts a pole 1/8 m from the held triangle's free vertex with a 1/4 m radius.
 */
export function test_motions_entity_cloth_capsule_exchange_clear_fixed_axis(): void {
  const base: IExchange = fixture();
  const body: IExchange["prop"]["bodies"][number] = base.prop.bodies[0]!;
  const props: IExchange = {
    ...base,
    pins: base.pins.slice(0, 3),
    prop: {
      ...base.prop,
      bodies: [
        {
          ...body,
          body: { ...body.body, centerOfMass: { x: 1 / 8, y: 0, z: 1 / 8 } },
        },
      ],
    },
    from: {
      position: { x: -9 / 4, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
    },
    rotation: {
      axis: { x: 0, y: 2, z: 0 },
      momentOfInertia: 1,
      initialAngularVelocity: -8 * Math.PI,
    },
  };
  const held: IPlan = prepare(props);
  const clear: IPlan = prepare({ ...props, playback: "clear-fixed-axis" });
  const display: IAutoMovieMotionEntityReader = AutoMovieEngineEntity.prepareReader(
    clear.prop,
  );
  const linkAt: (t: number) => IAutoMovieRigidTransform = display.link("root");
  const shape = body.shapes[0]!;
  if (shape.kind !== "capsule") throw new Error("Expected the capsule fixture.");
  const tolerance: number = 1e-12;

  for (const { frame, originX } of [
    { frame: 71, originX: -129 / 64 },
    { frame: 67, originX: -141 / 64 },
    { frame: 71, originX: -129 / 64 },
  ]) {
    const t: number = AutoMovieEngineProduction.productionFrameBoundaryToSeconds(
      {
        frame,
        frameRate: { numerator: 16, denominator: 1 },
      },
    );
    const root: IAutoMovieRigidTransform = display.root(t);
    const link: IAutoMovieRigidTransform = linkAt(t);
    const capsule: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose(link)(
      shape.transform,
    );
    const place: (point: IAutoMovieVector3) => IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint(
      capsule,
    );
    TestValidator.predicate(
      `film frame ${frame} shows the release winding around the moving body center`,
      vclose(root.position, { x: originX + 1 / 8, y: 0, z: 1 / 8 }, tolerance) &&
        qclose(root.rotation, { x: -1 / 2, y: -1 / 2, z: 1 / 2, w: 1 / 2 }, tolerance) &&
        vclose(link.position, { x: originX + 1 / 8, y: 1 / 8, z: 1 / 8 }, tolerance) &&
        vclose(capsule.position, { x: originX + 1 / 8, y: 1 / 4, z: 1 / 8 }, tolerance) &&
        qclose(capsule.rotation, props.from.rotation, tolerance) &&
        vclose(place({ x: 0, y: -1 / 2, z: 0 }), { x: originX + 5 / 8, y: 1 / 4, z: 1 / 8 }, tolerance) &&
        vclose(place({ x: 0, y: 1 / 2, z: 0 }), { x: originX - 3 / 8, y: 1 / 4, z: 1 / 8 }, tolerance) &&
        clear.at(t) === clear.at(t - 1 / 16) &&
        vclose(clear.at(t).propVelocity, props.velocity, tolerance),
    );
  }

  for (const t of [
    clear.prop.end + 1,
    props.start + 1 / 4,
    props.start - 1,
    clear.prop.end,
    props.start,
  ]) {
    const pose: IAutoMovieRigidTransform = clear.prop.pose(t).root;
    const key: IAutoMovieRigidTransform = held.prop.pose(t).root;
    TestValidator.predicate(
      `stored root at film second ${t}`,
      vclose(pose.position, key.position, 0) &&
        vclose(pose.rotation, key.rotation, 0) &&
        nclose(pose.rotation.w, key.rotation.w, 0),
    );
  }

  const roundedStart: number = 2 ** 50;
  const dt: number = 3 / 5;
  const rounded: IPlan = prepare({
    ...props,
    start: roundedStart,
    domain: {
      ...props.domain,
      solver: { ...props.domain.solver, fixedStepDuration: dt },
    },
    rotation: {
      ...props.rotation!,
      initialAngularVelocity: -Math.PI / (2 * dt),
    },
    playback: "clear-fixed-axis",
  });
  const [a, b]: readonly [IAutoMovieVector3, IAutoMovieVector3] = poles(
    rounded,
    roundedStart + 3 / 4,
  );
  const sine: number = Math.sqrt(3) / 2;
  TestValidator.predicate(
    "one third of the second placed span advances a third of a solver step from the stored angle",
    rounded.prop.end === roundedStart + 5 / 4 &&
      vclose(a, { x: -33 / 20 + 5 * sine / 8, y: 1 / 4, z: 7 / 16 }, tolerance) &&
      vclose(b, { x: -33 / 20 - 3 * sine / 8, y: 1 / 4, z: -1 / 16 }, tolerance),
  );

  const pins: readonly IAutoMovieSoftBodyResolvedAnchor[] = [
    { particle: 1, position: { x: 1, y: 1 / 4, z: 1 / 8 } },
    { particle: 2, position: { x: 1, y: 1 / 4, z: 9 / 8 } },
  ];
  const crossing: IExchange = {
    ...props,
    pins: [pins, pins],
    domain: {
      ...props.domain,
      rest: [0, 1 / 4, 1 / 8, 1, 1 / 4, 1 / 8, 1, 1 / 4, 9 / 8],
    },
    from: { ...props.from, position: { x: -3 / 4, y: 0, z: 0 } },
    velocity: { x: 0, y: 0, z: 0 },
  };
  const discrete: IPlan = prepare(crossing);
  TestValidator.predicate(
    "both stored capsules miss the particle before the continuous turn is requested",
    nclose(discrete.at(discrete.prop.end).positions[0]!, 0, tolerance) &&
      vclose(discrete.at(discrete.prop.end).propVelocity, crossing.velocity, tolerance) &&
      qclose(discrete.prop.pose(discrete.prop.end).root.rotation, props.from.rotation, tolerance),
  );
  refuses(
    { ...crossing, playback: "clear-fixed-axis" },
    "$input.playback",
    "separation unproven",
  );
  refuses(
    { ...props, rotation: undefined, playback: "clear-fixed-axis" },
    "$input.playback",
    "clear-fixed-axis",
  );
}
