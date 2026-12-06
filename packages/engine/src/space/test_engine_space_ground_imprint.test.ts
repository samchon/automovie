import { AutoMovieEngineGroundImprint } from "@automovie/engine";
import type {
  IAutoMovieMotionGround,
  IAutoMovieVector3,
  IAutoMovieWorldGroundSample,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A contact lowers the support samples at its start and leaves a permanent print.
 *
 * Scenarios:
 * 1. Press two separate footprints and read before, during and after release.
 * 2. Rigid support retains its identity and yields no print or penetration.
 * 3. Material, interval and grid refusals occur in preparation.
 * 4. Read shared edges, simultaneous starts, uncovered points and earlier seconds again.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies persistence, preparation refusals, shared footprint boundaries, and coincident starts.
 * @evidence contracts/development/testing.md#behavioral-verification Exercises public preparation, surface reads, paired samples, print metadata and bound contact readers. Reads authored seconds in both orders across closed footprint bounds.
 * @evidence contracts/development/testing.md#independent-expectations Winkler compliance 0.01 m/Pa times 100 N over 4 m² gives 0.25 m. A 0.2 m cap sets that print. A corner cell has one lowered node, so its midpoint is 0.2/4 m below the original ground.
 */
export function test_engine_space_ground_imprint(): void {
  const ground: IAutoMovieMotionGround = {
    height: (): number => 2,
    normal: (): IAutoMovieVector3 => ({ x: 0, y: 1, z: 0 }),
    friction: (): number => 0.5,
  };
  const material: AutoMovieEngineGroundImprint.IMaterial = {
    compliance: 0.01,
    depth: 0.2,
    compression: 1,
    repose: 45,
    spacing: 1,
  };
  const first: AutoMovieEngineGroundImprint.IContact = {
    start: 1,
    end: 2,
    load: 100,
    outline: (t: number): readonly IAutoMovieVector3[] => {
      if (t !== 1) throw new Error("The outline is authored at press onset.");
      return square(0);
    },
  };
  const second: AutoMovieEngineGroundImprint.IContact = {
    start: 2,
    end: 3,
    load: 40,
    outline: (): readonly IAutoMovieVector3[] => square(3),
  };
  const prepared = AutoMovieEngineGroundImprint.prepare({
    ground,
    material,
    contacts: [first, second],
  });
  if (!prepared.success) throw new Error(prepared.fix);
  const { at, prints, sunk }: AutoMovieEngineGroundImprint.IPrepared =
    prepared.value;
  const firstSink: (t: number) => number = sunk(0);
  const secondSink: (t: number) => number = sunk(1);
  TestValidator.predicate(
    "before contact returns the original support",
    () => at(0) === ground,
  );
  TestValidator.equals("print count", prints.length, 2);
  TestValidator.equals(
    "print contact and instant",
    [prints[0]!.contact, prints[0]!.time],
    [0, 1],
  );
  TestValidator.predicate("capped first print", () =>
    nclose(prints[0]!.depth, 0.2, 1e-12),
  );
  TestValidator.predicate("uncapped second print", () =>
    nclose(prints[1]!.depth, 0.1, 1e-12),
  );
  TestValidator.predicate(
    "later support includes both impressions",
    () =>
      nclose(at(3).height(1, 1), 1.8, 1e-12) &&
      nclose(at(3).height(4, 1), 1.9, 1e-12),
  );
  TestValidator.predicate("earlier support preserves the second area", () =>
    nclose(at(1).height(4, 1), 2, 1e-12),
  );
  const pressed: IAutoMovieMotionGround = at(1);
  TestValidator.predicate("bilinear corner cell midpoint", () =>
    nclose(pressed.height(0.5, 0.5), 1.95, 1e-12),
  );
  TestValidator.predicate("boundary at the original height", () =>
    nclose(pressed.height(0, 1), 2, 1e-12),
  );
  TestValidator.predicate(
    "paired sample reads marked height and unknown normal",
    () => {
      const sample = pressed.sample?.(1, 1);
      return (
        sample !== undefined &&
        nclose(sample.height, 1.8, 1e-12) &&
        sample.normal === null
      );
    },
  );
  TestValidator.predicate("support friction is preserved", () =>
    nclose(pressed.friction?.(1, 1) ?? 0, 0.5, 1e-12),
  );
  TestValidator.predicate("start belongs to the contact", () =>
    nclose(firstSink(1), 0.2, 1e-12),
  );
  TestValidator.equals("end is excluded", firstSink(2), 0);
  TestValidator.predicate("adjacent contact starts exactly at handoff", () =>
    nclose(secondSink(2), 0.1, 1e-12),
  );
  TestValidator.equals("unknown index", sunk(2)(2), 0);

  const rigid = AutoMovieEngineGroundImprint.prepare({
    ground,
    material: { ...material, compliance: 0 },
    contacts: [
      {
        ...first,
        outline: (): readonly IAutoMovieVector3[] => {
          throw new Error("Rigid ground needs no outline.");
        },
      },
    ],
  });
  if (!rigid.success) throw new Error(rigid.fix);
  TestValidator.predicate(
    "rigid support identity",
    () => rigid.value.at(1) === ground,
  );
  TestValidator.equals(
    "rigid prints and sink",
    [rigid.value.prints.length, rigid.value.sunk(0)(1)],
    [0, 0],
  );

  TestValidator.predicate("partial compression requires redistribution", () => {
    const result = AutoMovieEngineGroundImprint.prepare({
      ground,
      material: { ...material, compression: 0 },
      contacts: [first],
    });
    return (
      !result.success &&
      result.type === "material" &&
      result.axis === "material.compression"
    );
  });
  TestValidator.predicate("empty contact window", () => {
    const result = AutoMovieEngineGroundImprint.prepare({
      ground,
      material,
      contacts: [{ ...first, end: first.start }],
    });
    return (
      !result.success &&
      result.type === "contact" &&
      result.axis === "contacts[0].end"
    );
  });
  TestValidator.predicate("crossed grid rectangle is refused", () => {
    const corners = square(0);
    const result = AutoMovieEngineGroundImprint.prepare({
      ground,
      material,
      contacts: [
        {
          ...first,
          outline: () => [corners[0]!, corners[2]!, corners[1]!, corners[3]!],
        },
      ],
    });
    return !result.success && result.axis === "contacts[0].outline";
  });
  TestValidator.predicate("off-grid outline", () => {
    const result = AutoMovieEngineGroundImprint.prepare({
      ground,
      material,
      contacts: [
        { ...first, outline: (): readonly IAutoMovieVector3[] => square(0.5) },
      ],
    });
    return (
      !result.success &&
      result.type === "contact" &&
      result.axis === "contacts[0].outline"
    );
  });
  TestValidator.predicate(
    "overlapping imprints need a coupled material response",
    () => {
      const result = AutoMovieEngineGroundImprint.prepare({
        ground,
        material,
        contacts: [
          second,
          {
            ...second,
            start: 2.5,
            outline: (): readonly IAutoMovieVector3[] => square(4),
          },
        ],
      });
      return (
        !result.success &&
        result.type === "contact" &&
        result.axis === "contacts[1].outline"
      );
    },
  );
  TestValidator.predicate("a slope beyond repose is refused", () => {
    const result = AutoMovieEngineGroundImprint.prepare({
      ground,
      material: { ...material, repose: 10 },
      contacts: [first],
    });
    return (
      !result.success &&
      result.type === "contact" &&
      result.axis === "contacts[0].load"
    );
  });

  checkHistory();
}

/**
 * A center sinks by its rectangle's load times 0.01 over four square metres.
 * Boundary nodes keep their height and lose their normals at the first press.
 * Uncovered points keep the base support's height and normal.
 */
function checkHistory(): void {
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const ground: IAutoMovieMotionGround = {
    height: (): number => 2,
    normal: (): IAutoMovieVector3 => up,
    sample: (): IAutoMovieWorldGroundSample => ({ height: 2, normal: up }),
  };
  const material: AutoMovieEngineGroundImprint.IMaterial = {
    compliance: 0.01,
    depth: 0.25,
    compression: 1,
    repose: 45,
    spacing: 1,
  };
  const prepared = AutoMovieEngineGroundImprint.prepare({
    ground,
    material,
    contacts: [
      contact(1.75, 80, 2, 0),
      contact(4.25, 40, 0, 0),
      contact(4.25, 20, 2, 2),
      contact(6.5, 60, -5, -4),
    ],
  });
  if (!prepared.success) throw new Error(prepared.fix);

  const beforeSharedStart: number = 4.25 - 2 ** -50;
  const points: readonly [
    t: number,
    x: number,
    z: number,
    delta: number,
    expectedNormal: IAutoMovieVector3 | null,
  ][] = [
    [1.75, 2, 1, 0, null],
    [beforeSharedStart, 1, 1, 0, up],
    [beforeSharedStart, 3, 3, 0, up],
    [4.25, 1, 1, 0.1, null],
    [4.25, 3, 3, 0.05, null],
    [4.25, 2, 2, 0, null],
    [6.5, -4, -3, 0.15, null],
    [6.5, 1, 3, 0, up],
    [6.5, 8, 8, 0, up],
    [1.75, 3, 1, 0.2, null],
    [1.75, 1, 1, 0, up],
  ];
  for (const [t, x, z, delta, expectedNormal] of points) {
    const view: IAutoMovieMotionGround = prepared.value.at(t);
    TestValidator.predicate("support at " + [t, x, z].join(", "), () => {
      const sample: IAutoMovieWorldGroundSample | undefined = view.sample?.(
        x,
        z,
      );
      const surfaceNormal: IAutoMovieVector3 | null | undefined =
        view.normal?.(x, z);
      return (
        nclose(view.height(x, z), 2 - delta, 1e-12) &&
        sample !== undefined &&
        nclose(sample.height, 2 - delta, 1e-12) &&
        (expectedNormal === null
          ? surfaceNormal === null && sample.normal === null
          : surfaceNormal !== null &&
            surfaceNormal !== undefined &&
            sample.normal !== null &&
            vclose(surfaceNormal, expectedNormal, 1e-12) &&
            vclose(sample.normal, expectedNormal, 1e-12))
      );
    });
  }

  function contact(
    start: number,
    load: number,
    x: number,
    z: number,
  ): AutoMovieEngineGroundImprint.IContact {
    return {
      start,
      end: start + 1,
      load,
      outline: (): readonly IAutoMovieVector3[] => square(x, z),
    };
  }
}

function square(x: number, z: number = 0): readonly IAutoMovieVector3[] {
  return [
    { x, y: 2, z },
    { x, y: 2, z: z + 2 },
    { x: x + 2, y: 2, z: z + 2 },
    { x: x + 2, y: 2, z },
  ];
}
