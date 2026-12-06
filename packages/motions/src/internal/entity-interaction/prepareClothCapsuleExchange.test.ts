import type { IAutoMovieRigidTransform, IAutoMovieMotionEntityReader, IAutoMovieSoftBodyResolvedAnchor, IAutoMovieVector3, IAutoMovieIndexedSoftCloth } from "@automovie/interface";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { ClothCapsuleExchangeFixture } from "../../../../../tooling/test-runner/src/support/motions/entity/internal/ClothCapsuleExchangeFixture";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineEntity, AutoMovieEngineProduction, AutoMovieEngineRigidTransform } from "@automovie/engine";

/** Assert a condition, naming the check. */
function predicate(title: string, condition: boolean): void {
  assert.ok(condition, title);
}

/**
 * Read a finite capsule prop and its pinned cloth on one film clock.
 *
 * Scenarios:
 * 1. A capsule mounted off the entity's root advances into one free vertex.
 *    Its normal reaction conserves linear momentum for that projection.
 * 2. The reaction changes the prop's next placement and the cloth's next
 *    projected position. An out-of-reach prop travels without any reaction.
 * 3. Move one pin on the last step, repeat and reverse seeks, and check the
 *    held samples and end poses through the public cloth and prop readers.
 * 4. Admit exact entry tangency. Refuse entry and prescribed-pin overlap,
 *    repeated pins, and masses, offsets or clocks that prevent a finite read.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies the contact, moving pin, held samples and located refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares the physical exchange at the public Motions entry and measures the cloth vertices, displayed entity root and prop velocity at authored seconds.
 * @evidence contracts/development/testing.md#independent-expectations The mounted capsule travels 3/16 m to x = -3/16, leaving its surface at x = 1/16. The free two-kilogram vertex gains 1/2 N s, so the two-kilogram prop loses 1/4 m/s and travels only 1/8 m on the next step.
 */
describe("entity cloth capsule exchange", () => {
  type IExchange = ClothCapsuleExchangeFixture.IExchange;
  type IPlan = ClothCapsuleExchangeFixture.IPlan;
  type ISample = ClothCapsuleExchangeFixture.ISample;
  const { fixture, prepare, refuses }: typeof ClothCapsuleExchangeFixture = ClothCapsuleExchangeFixture;

  test("read a finite capsule prop and its pinned cloth on one film clock", () => {
    const props: IExchange = fixture();
    const { start }: IExchange = props;
    const plan: IPlan = prepare(props);
    const far: IPlan = prepare({
      ...props,
      from: { ...props.from, position: { x: -9 / 4, y: 0, z: 0 } },
    });
    const tolerance: number = 1e-12;
    const first: ISample = plan.at(start + 1 / 4);
    const second: ISample = plan.at(start + 1 / 2);
    const firstRoot: IAutoMovieRigidTransform = plan.prop.pose(
      start + 1 / 4,
    ).root;
    const secondRoot: IAutoMovieRigidTransform = plan.prop.pose(
      start + 1 / 2,
    ).root;
    predicate(
      "the mounted capsule gives the cloth half a newton-second and receives its opposite",
      plan.prop.entity === props.prop &&
        vclose(firstRoot.position, { x: -7 / 16, y: 0, z: 0 }, tolerance) &&
        qclose(firstRoot.rotation, props.from.rotation, tolerance) &&
        nclose(first.positions[0]!, 1 / 16, tolerance) &&
        nclose(first.velocities[0]!, 1 / 4, tolerance) &&
        vclose(first.propVelocity, { x: 1 / 2, y: 0, z: 0 }, tolerance) &&
        nclose(2 * first.velocities[0]! + 2 * first.propVelocity.x, 2 * props.velocity.x, tolerance),
    );
    const farSecond: ISample = far.at(start + 1 / 2);
    predicate(
      "the reduced next prop displacement places the cloth on the new capsule surface",
      vclose(secondRoot.position, { x: -5 / 16, y: 0, z: 0 }, tolerance) &&
        nclose(second.positions[0]!, 3 / 16, tolerance) &&
        nclose(second.positions[1]!, 0, tolerance) &&
        vclose(far.prop.pose(start + 1 / 2).root.position, { x: -15 / 8, y: 0, z: 0 }, tolerance) &&
        nclose(farSecond.positions[0]!, 0, tolerance) &&
        vclose(farSecond.propVelocity, props.velocity, tolerance),
    );

    const last: ISample = plan.at(start + 3 / 4);
    const farLast: ISample = far.at(start + 3 / 4);
    const before: ISample = plan.at(start - 10);
    const replay: ISample = plan.at(start + 1 / 4);
    predicate(
      "the exact pin target carries the patch and remains part of the held closing sample",
      nclose(last.positions[3]!, 9 / 8, tolerance) &&
        nclose(last.velocities[3]!, 0, tolerance) &&
        nclose(farLast.positions[3]!, 9 / 8, tolerance) &&
        farLast.positions[0]! > 0 &&
        plan.indices.length === 3 && plan.indices[2] === 2 &&
        plan.prop.start === start && plan.prop.end === start + 3 / 4 &&
        nclose(before.positions[0]!, 0, tolerance) &&
        nclose(plan.at(start + 1 / 4 - 1e-9).positions[0]!, 0, tolerance) &&
        nclose(plan.at(start + 1 / 4 + 1e-9).positions[0]!, first.positions[0]!, tolerance) &&
        nclose(replay.positions[0]!, first.positions[0]!, tolerance) &&
        vclose(replay.propVelocity, first.propVelocity, tolerance) &&
        nclose(plan.at(start + 10).positions[0]!, last.positions[0]!, tolerance) &&
        vclose(plan.prop.pose(start - 10).root.position, props.from.position, tolerance) &&
        vclose(plan.prop.pose(start + 10).root.position, plan.prop.pose(plan.prop.end).root.position, tolerance),
    );

    const tangent: IPlan = prepare({
      ...props,
      from: { ...props.from, position: { x: -1 / 2, y: 0, z: 0 } },
    });
    predicate(
      "contact is admitted exactly at the entry surface",
      nclose(tangent.at(start).positions[0]!, 0, tolerance),
    );
    refuses(
      { ...props, from: { ...props.from, position: { x: -7 / 16, y: 0, z: 0 } } },
      "$input.from.position",
    );
    const [zero, , third, fourth]: IExchange["pins"] = props.pins;
    refuses(
      {
        ...props,
        pins: [
          zero!,
          [{ particle: 1, position: { x: -3 / 16, y: 0, z: 0 } }, zero![1]!],
          third!,
          fourth!,
        ],
      },
      "$input.pins[1][0].position",
    );
    refuses(
      { ...props, pins: [zero!, [zero![0]!, zero![0]!], third!, fourth!] },
      "$input.pins[1][1].particle",
    );
    const body: IExchange["prop"]["bodies"][number] = props.prop.bodies[0]!;
    for (const mass of [Infinity, Number.MIN_VALUE])
      refuses({ ...props, prop: { ...props.prop, bodies: [{ ...body, body: { ...body.body, mass } }] } }, "$input.prop.bodies[0].body.mass");
    refuses(
      {
        ...props,
        from: { ...props.from, position: { x: Number.MAX_VALUE, y: 0, z: 0 } },
      },
      "$input.from.position",
    );
    refuses({ ...props, start: 2 ** 54 }, "$input.start");
  });
});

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
describe("entity cloth capsule exchange clear fixed axis", () => {
  type IExchange = ClothCapsuleExchangeFixture.IExchange;
  type IPlan = ClothCapsuleExchangeFixture.IPlan;
  const { fixture, poles, prepare, refuses }: typeof ClothCapsuleExchangeFixture = ClothCapsuleExchangeFixture;

  test("show a clear capsule's continuous fixed-axis turn on the film frame grid", () => {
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
      predicate(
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
      predicate(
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
    predicate(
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
    predicate(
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
  });
});

/**
 * Read a fixed-attitude capsule's prepared translation on separated cloth steps.
 *
 * Scenarios:
 * 1. The mounted poles move between keys while the cloth and pin samples hold.
 *    Exact keys and out-of-range seeks agree with the default held plan.
 * 2. A rounded film span reads the corresponding fraction of its solver step.
 * 3. Rotation and a projected contact each refuse clear translation playback.
 * 4. An opening tangent and a sweep through a triangle placed by its initial pins both refuse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the placed sweep, its clock, the paired held case and the unsupported cases.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the exchange and the actual mounted capsule through the public entry points at authored and off-grid film times, then exercises located playback refusals.
 * @evidence contracts/development/testing.md#independent-expectations At three quarters of a metre per second the root moves 3/32 m in an eighth of a second. The mounted poles add 1/4 m in X and extend to plus and minus 1/2 m in Z. The crossing capsule travels from y = -1 to y = 1. At the midpoint its axis crosses the triangle with pins placed at x = 2, while the rest triangle is entirely at x <= 0.
 */
describe("entity cloth capsule exchange clear translation", () => {
  type IExchange = ClothCapsuleExchangeFixture.IExchange;
  type IPlan = ClothCapsuleExchangeFixture.IPlan;
  const { fixture, poles, prepare, refuses }: typeof ClothCapsuleExchangeFixture = ClothCapsuleExchangeFixture;

  test("read a fixed-attitude capsule's prepared translation on separated cloth steps", () => {
    const props: IExchange = fixture();
    const { start }: IExchange = props;
    const far: IExchange = {
      ...props,
      from: { ...props.from, position: { x: -9 / 4, y: 0, z: 0 } },
    };
    const held: IPlan = prepare(far);
    const clear: IPlan = prepare({ ...far, playback: "clear-translation" });
    const tolerance: number = 1e-12;
    const mid: number = start + 1 / 8;
    const [a, b]: readonly [IAutoMovieVector3, IAutoMovieVector3] = poles(
      clear,
      mid,
    );
    predicate(
      "the placed capsule translates from the opening velocity at an off-grid second",
      vclose(held.prop.pose(mid).root.position, far.from.position, tolerance) &&
        vclose(clear.prop.pose(mid).root.position, { x: -69 / 32, y: 0, z: 0 }, tolerance) &&
        vclose(a, { x: -61 / 32, y: 0, z: -1 / 2 }, tolerance) &&
        vclose(b, { x: -61 / 32, y: 0, z: 1 / 2 }, tolerance) &&
        qclose(clear.prop.pose(mid).root.rotation, far.from.rotation, tolerance) &&
        clear.prop.rate(mid) === null,
    );
    predicate(
      "every exact key and the outer holds keep their original pose and cloth state",
      clear.prop.start === start && clear.prop.end === start + 3 / 4 &&
        [start + 1, start + 3 / 4, start + 1 / 2, start + 1 / 4, start, start - 1]
          .every((t: number): boolean =>
            vclose(clear.prop.pose(t).root.position, held.prop.pose(t).root.position, tolerance) &&
            qclose(clear.prop.pose(t).root.rotation, held.prop.pose(t).root.rotation, tolerance) &&
            clear.at(t).positions.every((x: number, i: number): boolean => nclose(x, held.at(t).positions[i]!, tolerance)) &&
            clear.at(t).velocities.every((x: number, i: number): boolean => nclose(x, held.at(t).velocities[i]!, tolerance)) &&
            vclose(clear.at(t).propVelocity, held.at(t).propVelocity, tolerance),
          ) &&
        nclose(clear.at(start + 5 / 8).positions[3]!, 1, tolerance) &&
        nclose(clear.at(start + 3 / 4).positions[3]!, 9 / 8, tolerance) &&
        vclose(clear.prop.pose(mid).root.position, { x: -69 / 32, y: 0, z: 0 }, tolerance),
    );

    const roundedStart: number = 2 ** 50;
    const rounded: IPlan = prepare({
      ...far,
      start: roundedStart,
      pins: far.pins.slice(0, 2),
      domain: {
        ...far.domain,
        solver: { ...far.domain.solver, fixedStepDuration: 3 / 5 },
      },
      playback: "clear-translation",
    });
    predicate(
      "half the placed film span advances half the fixed solver step",
      rounded.prop.end === roundedStart + 1 / 2 &&
        vclose(rounded.prop.pose(roundedStart + 1 / 4).root.position, { x: -81 / 40, y: 0, z: 0 }, tolerance) &&
        vclose(rounded.prop.pose(rounded.prop.end).root.position, { x: -9 / 5, y: 0, z: 0 }, tolerance),
    );

    refuses(
      {
        ...far,
        rotation: { axis: { x: 0, y: 1, z: 0 }, momentOfInertia: 1 },
        playback: "clear-translation",
      },
      "$input.playback",
    );
    refuses(
      { ...props, playback: "clear-translation" },
      "$input.playback",
      "capsule contact projection",
    );

    const tangent: IExchange = {
      ...props,
      pins: props.pins.slice(0, 2),
      from: { ...props.from, position: { x: -1 / 2, y: 0, z: 0 } },
      velocity: { x: -3 / 4, y: 0, z: 0 },
    };
    const tangentHeld: IPlan = prepare(tangent);
    predicate(
      "the default step departs from an opening tangent without a projection",
      vclose(
        tangentHeld.at(tangentHeld.prop.end).propVelocity,
        tangent.velocity,
        tolerance,
      ),
    );
    refuses(
      { ...tangent, playback: "clear-translation" },
      "$input.playback",
      "separation unproven",
    );

    const pins: readonly IAutoMovieSoftBodyResolvedAnchor[] = [
      { particle: 1, position: { x: 2, y: 0, z: -1 } },
      { particle: 2, position: { x: 2, y: 0, z: 1 } },
    ];
    const crossing: IExchange = {
      ...props,
      domain: { ...props.domain, rest: [0, 0, 0, -2, 0, -1, -2, 0, 1] },
      pins: [pins, pins],
      from: { ...props.from, position: { x: 3 / 4, y: -1, z: 0 } },
      velocity: { x: 0, y: 8, z: 0 },
    };
    const discrete: IPlan = prepare(crossing);
    predicate(
      "the actual pinned triangle has clear end placements and no particle reaction",
      nclose(discrete.at(start).positions[3]!, 2, tolerance) &&
        nclose(poles(discrete, start)[0].y, -1, tolerance) &&
        nclose(poles(discrete, discrete.prop.end)[0].y, 1, tolerance) &&
        vclose(discrete.at(discrete.prop.end).propVelocity, crossing.velocity, tolerance),
    );
    refuses(
      { ...crossing, playback: "clear-translation" },
      "$input.playback",
      "separation unproven",
    );
  });
});

/**
 * Drive a displayed capsule's fixed-axis rotation from the cloth impulse.
 *
 * Scenarios:
 * 1. An off-center normal impulse changes the next root attitude and rotates
 *    the mounted capsule's two poles around its translating midpoint.
 * 2. A future pin intersects only the rotated boundary. A longitudinal axis,
 *    an authored center aligned with the impulse, or no contact yields no turn.
 *    A partly offset center halves the moment and determines the rotation pivot.
 * 3. An invalid axis, inertia, or angular step causes a located refusal.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies the turn, the displayed poles, the pin intersection, the zero moments and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the coupled cloth and the posed capsule entity at its public film keys, then admits a pin against the original placement and refuses it against the rotated placement.
 * @evidence contracts/development/testing.md#independent-expectations A -1/2 N s impulse acts at z = 1/4 m, giving -1/8 N m s about +Y. Inertia 1/(16 pi) kg m² and a 1/4 s step give the next placement a -pi/2 turn. Shifting the pivot by 1/8 m toward the contact halves this angle.
 */
describe("entity cloth capsule exchange fixed axis", () => {
  type IExchange = ClothCapsuleExchangeFixture.IExchange;
  type IPlan = ClothCapsuleExchangeFixture.IPlan;
  const { fixture, poles, prepare, refuses }: typeof ClothCapsuleExchangeFixture = ClothCapsuleExchangeFixture;

  test("drive a displayed capsule's fixed-axis rotation from the cloth impulse", () => {
    const fixtureProps: IExchange = fixture();
    const props: IExchange = {
      ...fixtureProps,
      domain: { ...fixtureProps.domain, rest: [0, 0, 1 / 4, 1, 0, 0, 1, 0, 1] },
      rotation: {
        axis: { x: 0, y: 2, z: 0 },
        momentOfInertia: 1 / (16 * Math.PI),
      },
    };
    const tolerance: number = 1e-12;
    const first: number = props.start + 1 / 4;
    const second: number = props.start + 1 / 2;
    const plan: IPlan = prepare(props);
    const firstRoot: IAutoMovieRigidTransform = plan.prop.pose(first).root;
    const secondRoot: IAutoMovieRigidTransform = plan.prop.pose(second).root;
    const [a, b]: readonly [IAutoMovieVector3, IAutoMovieVector3] = poles(
      plan,
      second,
    );
    predicate(
      "the impulse first changes velocity, then rotates the offset poles about the translating midpoint",
      nclose(plan.at(first).positions[0]!, 1 / 16, tolerance) &&
        nclose(plan.at(first).positions[2]!, 1 / 4, tolerance) &&
        vclose(plan.at(first).propVelocity, { x: 1 / 2, y: 0, z: 0 }, tolerance) &&
        vclose(firstRoot.position, { x: -7 / 16, y: 0, z: 0 }, tolerance) &&
        qclose(firstRoot.rotation, props.from.rotation, tolerance) &&
        qclose(plan.prop.pose(second - 1e-9).root.rotation, props.from.rotation, tolerance) &&
        qclose(secondRoot.rotation, { x: 0, y: -Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }, tolerance) &&
        vclose(secondRoot.position, { x: -1 / 16, y: 0, z: -1 / 4 }, tolerance) &&
        vclose(a, { x: 7 / 16, y: 0, z: 0 }, tolerance) &&
        vclose(b, { x: -9 / 16, y: 0, z: 0 }, tolerance),
    );

    const [zero, one, two, three]: IExchange["pins"] = props.pins;
    const rotatedPin: IExchange["pins"] = [
      zero!,
      one!,
      [{ particle: 1, position: { x: 1 / 4, y: 0, z: 0 } }, two![1]!],
      three!,
    ];
    const linear: IPlan = prepare({
      ...props,
      pins: rotatedPin,
      rotation: undefined,
    });
    refuses({ ...props, pins: rotatedPin }, "$input.pins[2][0].position");
    const option: NonNullable<IExchange["rotation"]> = props.rotation!;
    const longitudinal: IPlan = prepare({
      ...props,
      rotation: { ...option, axis: { x: 0, y: 0, z: 1 } },
    });
    const body: IExchange["prop"]["bodies"][number] = props.prop.bodies[0]!;
    const alignedCenter: IPlan = prepare({
      ...props,
      prop: {
        ...props.prop,
        bodies: [
          {
            ...body,
            body: { ...body.body, centerOfMass: { x: 1 / 8, y: 0, z: 1 / 4 } },
          },
        ],
      },
    });
    const offsetCenter: IPlan = prepare({
      ...props,
      prop: {
        ...props.prop,
        bodies: [
          {
            ...body,
            body: { ...body.body, centerOfMass: { x: 1 / 8, y: 0, z: 1 / 8 } },
          },
        ],
      },
    });
    const offsetRoot: IAutoMovieRigidTransform = offsetCenter.prop.pose(
      second,
    ).root;
    predicate(
      "an authored center both halves the angular impulse and fixes the rotation pivot",
      qclose(offsetRoot.rotation, { x: 0, y: -Math.sin(Math.PI / 8), z: 0, w: Math.cos(Math.PI / 8) }, tolerance) &&
        vclose(offsetRoot.position, { x: -1 / 16 - Math.SQRT1_2 / 8, y: 0, z: 1 / 8 - 3 * Math.SQRT1_2 / 8 }, tolerance),
    );
    const far: IPlan = prepare({
      ...props,
      from: { ...props.from, position: { x: -9 / 4, y: 0, z: 0 } },
    });
    for (const held of [linear, longitudinal, alignedCenter])
      predicate(
        "without an axial moment, the impulse still gives the same linear displacement",
        vclose(held.prop.pose(second).root.position, { x: -5 / 16, y: 0, z: 0 }, tolerance) &&
          qclose(held.prop.pose(second).root.rotation, props.from.rotation, tolerance) &&
          vclose(held.at(first).propVelocity, plan.at(first).propVelocity, tolerance),
      );
    predicate(
      "a capsule outside contact preserves its initial velocity and attitude",
      vclose(far.prop.pose(second).root.position, { x: -15 / 8, y: 0, z: 0 }, tolerance) &&
        qclose(far.prop.pose(second).root.rotation, props.from.rotation, tolerance) &&
        vclose(far.at(second).propVelocity, props.velocity, tolerance),
    );
    for (const axis of [{ x: 0, y: 0, z: 0 }, { x: 0, y: Infinity, z: 0 }])
      refuses({ ...props, rotation: { ...option, axis } }, "$input.rotation.axis");
    for (const momentOfInertia of [0, -1, Infinity, Number.MIN_VALUE])
      refuses({ ...props, rotation: { ...option, momentOfInertia } }, "$input.rotation.momentOfInertia");
  });
});

/**
 * Release a clear capsule with a signed rate about a world axis.
 *
 * Scenarios:
 * 1. The opening key keeps the supplied root and mounted poles. A negative
 *    rate turns the posed capsule on later keys around its authored center.
 * 2. The prop and cloth hold between keys and after the closing key.
 * 3. The release step refuses overflow, and clear translation refuses rotation.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies the world axis, authored pivot, held reads and located refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Authors the signed rate through capsuleExchange and reads the mounted poles through the public entity pose at release, later keys and off-grid seconds.
 * @evidence contracts/development/testing.md#independent-expectations At -2 pi radians per second a quarter-second step turns -90 degrees about world Y. The two opening poles are -5/8 and 3/8 m in Z relative to the authored center. They become those offsets along negative X after the first step, and along negative Z after the second. The center advances 3/16 m in X on each key.
 */
describe("entity cloth capsule exchange release spin clear", () => {
  type IExchange = ClothCapsuleExchangeFixture.IExchange;
  type IPlan = ClothCapsuleExchangeFixture.IPlan;
  const { fixture, poles, prepare, refuses }: typeof ClothCapsuleExchangeFixture = ClothCapsuleExchangeFixture;

  test("release a clear capsule with a signed rate about a world axis", () => {
    const base: IExchange = fixture();
    const body: IExchange["prop"]["bodies"][number] = base.prop.bodies[0]!;
    const rotation: NonNullable<IExchange["rotation"]> = {
      axis: { x: 0, y: 2, z: 0 },
      momentOfInertia: 1,
      initialAngularVelocity: -2 * Math.PI,
    };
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
      rotation,
    };
    const { start }: IExchange = props;
    const first: number = start + 1 / 4;
    const last: number = start + 1 / 2;
    const tolerance: number = 1e-12;
    const plan: IPlan = prepare(props);
    const finalRoot: IAutoMovieRigidTransform = plan.prop.pose(last).root;
    const [lastA, lastB]: readonly [IAutoMovieVector3, IAutoMovieVector3] =
      poles(plan, last + 1);
    predicate(
      "the clear capsule keeps its rate and reaches the held half turn",
      plan.prop.start === start && plan.prop.end === last &&
        vclose(finalRoot.position, { x: -15 / 8, y: 0, z: 1 / 4 }, tolerance) &&
        vclose(lastA, { x: -15 / 8, y: 1 / 4, z: 3 / 4 }, tolerance) &&
        vclose(lastB, { x: -15 / 8, y: 1 / 4, z: -1 / 4 }, tolerance) &&
        vclose(plan.at(last + 1).propVelocity, props.velocity, tolerance),
    );

    for (const t of [start, start + 1 / 8, start - 1]) {
      const root: IAutoMovieRigidTransform = plan.prop.pose(t).root;
      const [a, b]: readonly [IAutoMovieVector3, IAutoMovieVector3] = poles(
        plan,
        t,
      );
      predicate(
        "the release root, poles and free particle hold until the first key",
        vclose(root.position, props.from.position, tolerance) &&
          qclose(root.rotation, props.from.rotation, tolerance) &&
          vclose(a, { x: -9 / 4, y: 1 / 4, z: -1 / 2 }, tolerance) &&
          vclose(b, { x: -9 / 4, y: 1 / 4, z: 1 / 2 }, tolerance) &&
          nclose(plan.at(t).positions[0]!, 0, tolerance) &&
          vclose(plan.at(t).propVelocity, props.velocity, tolerance),
      );
    }
    for (const t of [first, last - 1e-9]) {
      const root: IAutoMovieRigidTransform = plan.prop.pose(t).root;
      const [a, b]: readonly [IAutoMovieVector3, IAutoMovieVector3] = poles(
        plan,
        t,
      );
      predicate(
        "a quarter turn about the world axis holds around the translated center",
        vclose(root.position, { x: -31 / 16, y: 0, z: 1 / 8 }, tolerance) &&
          qclose(root.rotation, { x: -1 / 2, y: -1 / 2, z: 1 / 2, w: 1 / 2 }, tolerance) &&
          vclose(a, { x: -23 / 16, y: 1 / 4, z: 1 / 8 }, tolerance) &&
          vclose(b, { x: -39 / 16, y: 1 / 4, z: 1 / 8 }, tolerance) &&
          nclose(plan.at(t).positions[0]!, 0, tolerance),
      );
    }

    const longStep: IAutoMovieIndexedSoftCloth = {
      ...props.domain,
      solver: {
        ...props.domain.solver,
        fixedStepDuration: 2,
        referenceSpeed: 1 / 4,
      },
    };
    refuses(
      {
        ...props,
        domain: longStep,
        rotation: { ...rotation, initialAngularVelocity: Number.MAX_VALUE },
      },
      "$input.rotation.initialAngularVelocity",
    );
    refuses({ ...props, playback: "clear-translation" }, "$input.playback");
  });
});

/**
 * Apply a normal reaction after an authored release turn puts the capsule in contact.
 *
 * Scenarios:
 * 1. The first quarter turn brings the capsule surface into the free vertex.
 * 2. The resulting axial impulse adds to the release rate. The displayed
 *    capsule turns a further half revolution at the next fixed key.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the first turn, its projection and the impulse-driven next turn.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the cloth projection, prop center velocity and mounted poles at both steps through the public exchange and entity pose.
 * @evidence contracts/development/testing.md#independent-expectations At the first turned key the segment points along X at z = -3/16 m, so its 1/4 m radius moves the 2 kg particle by 1/16 m in Z. Over 1/4 s the opposite impulse is -1/2 N s, acting at x = 3/8 m relative to the center. This gives 3/16 N m s about +Y. Inertia 3/(32 pi) kg m² raises the rate by 2 pi rad/s, giving 4 pi rad/s and a further pi radians on the next step.
 */
describe("entity cloth capsule exchange release spin reaction", () => {
  type IExchange = ClothCapsuleExchangeFixture.IExchange;
  type IPlan = ClothCapsuleExchangeFixture.IPlan;
  type ISample = ClothCapsuleExchangeFixture.ISample;
  const { fixture, poles, prepare, refuses }: typeof ClothCapsuleExchangeFixture = ClothCapsuleExchangeFixture;

  test("apply a normal reaction after an authored release turn puts the capsule in contact", () => {
    const base: IExchange = fixture();
    const props: IExchange = {
      ...base,
      pins: base.pins.slice(0, 3),
      from: { ...base.from, position: { x: -5 / 8, y: 0, z: -3 / 8 } },
      velocity: { x: 0, y: 0, z: 3 / 4 },
      rotation: {
        axis: { x: 0, y: 1, z: 0 },
        momentOfInertia: 3 / (32 * Math.PI),
        initialAngularVelocity: 2 * Math.PI,
      },
    };
    const plan: IPlan = prepare(props);
    const first: number = props.start + 1 / 4;
    const second: number = props.start + 1 / 2;
    const tolerance: number = 1e-12;
    const [firstA, firstB]: readonly [IAutoMovieVector3, IAutoMovieVector3] = poles(
      plan,
      first,
    );
    const contact: ISample = plan.at(first);
    predicate(
      "the first turned segment projects the free particle and slows the prop",
      vclose(firstA, { x: -7 / 8, y: 0, z: -3 / 16 }, tolerance) &&
        vclose(firstB, { x: 1 / 8, y: 0, z: -3 / 16 }, tolerance) &&
        nclose(contact.positions[0]!, 0, tolerance) &&
        nclose(contact.positions[2]!, 1 / 16, tolerance) &&
        nclose(contact.velocities[2]!, 1 / 4, tolerance) &&
        vclose(contact.propVelocity, { x: 0, y: 0, z: 1 / 2 }, tolerance),
    );
    const [secondA, secondB]: readonly [IAutoMovieVector3, IAutoMovieVector3] = poles(
      plan,
      second,
    );
    const next: IAutoMovieRigidTransform = plan.prop.pose(second).root;
    predicate(
      "the axial impulse adds a quarter turn to the next release-rate quarter turn",
      qclose(next.rotation, { x: 0, y: Math.SQRT1_2, z: 0, w: -Math.SQRT1_2 }, tolerance) &&
        vclose(next.position, { x: -3 / 8, y: 0, z: -5 / 16 }, tolerance) &&
        vclose(secondA, { x: 1 / 8, y: 0, z: -1 / 16 }, tolerance) &&
        vclose(secondB, { x: -7 / 8, y: 0, z: -1 / 16 }, tolerance) &&
        qclose(plan.prop.pose(second - 1e-9).root.rotation, plan.prop.pose(first).root.rotation, tolerance) &&
        nclose(plan.at(second - 1e-9).positions[2]!, 1 / 16, tolerance),
    );
    refuses(
      { ...props, playback: "clear-fixed-axis" },
      "$input.playback",
      "capsule contact projection",
    );
  });
});
