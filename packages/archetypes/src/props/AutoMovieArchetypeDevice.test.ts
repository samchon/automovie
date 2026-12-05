import {
  archetypeBandSweep,
} from "../../../../test/src/features/internal/archetypeBandSweep";
import {
  archetypeExtent,
} from "../../../../test/src/features/internal/archetypeExtent";
import { assert, describe, test } from "../../../../test/src/support/unit";
import {
  AutoMovieArchetypeCamera as Camera,
  AutoMovieArchetypeDevice as Device,
  AutoMovieArchetypeDevice,
  AutoMovieArchetypePhone as Phone,
  AutoMovieArchetypeRadio as Radio,
  AutoMovieArchetypeRemote as Remote,
  AutoMovieArchetypeTablet as Tablet,
} from "../index";

describe("Saved handheld recipes", (): void => {
  test("replay every saved kind through its named producer", (): void => {
    const cases: ReadonlyArray<readonly [
      Device.IParams,
      (explicit: boolean, seed?: number) => ReturnType<typeof Device.create>,
    ]> = [
      [{ kind: "phone", id: "phone-use", width: 0.0642 }, (fixed, seed) => Phone.create(fixed ? { id: "phone-use", width: 0.0642 } : {}, seed)],
      [{ kind: "remote", id: "remote-use", height: 0.142, mass: 0.085 }, (fixed, seed) => Remote.create(fixed ? { id: "remote-use", height: 0.142, mass: 0.085 } : {}, seed)],
      [{ kind: "camera", id: "camera-use", model: "x100vi" }, (fixed, seed) => Camera.create(fixed ? { id: "camera-use", model: "x100vi" } : {}, seed)],
      [{ kind: "tablet", id: "tablet-use", model: "cellular" }, (fixed, seed) => Tablet.create(fixed ? { id: "tablet-use", model: "cellular" } : {}, seed)],
      [{ kind: "walkieTalkie", id: "radio-use", model: "liIon1600" }, (fixed, seed) => Radio.create(fixed ? { id: "radio-use", model: "liIon1600" } : {}, seed)],
    ];
    for (const [params, named] of cases)
      for (const seed of [undefined, 31]) {
        const defaults = Device.create({ kind: params.kind }, seed);
        const explicit = Device.create(params, seed);
        assert.equal(defaults.id, "device");
        assert.equal(explicit.id, params.id);
        assert.equal(JSON.stringify(defaults), JSON.stringify(named(false, seed)), params.kind);
        assert.equal(JSON.stringify(explicit), JSON.stringify(named(true, seed)), params.kind);
      }
  });

  test("replay a legacy phone or remote whose record includes a camera model", (): void => {
    for (const kind of ["phone", "remote"] as const) {
      // Legacy JSON predates the kind-specific model type.
      const saved = JSON.parse(JSON.stringify({ kind, model: "grIII" })) as Device.IParams;
      assert.equal(
        JSON.stringify(Device.create(saved, 31)),
        JSON.stringify(Device.create({ kind }, 31)),
      );
    }
  });
});

test("keeps handheld sizes and grip frames within their cited geometry", (): void => {
  /** Apple's tablet specification. */
  const IPAD: string = "Apple iPad (10th generation)";

  /** Motorola's portable radio data sheet. */
  const RADIO: string = "Motorola MOTOTRBO CP200d";

  function device(
    kind: "tablet" | "walkieTalkie",
    seed: number,
  ): ReturnType<typeof AutoMovieArchetypeDevice.create> {
    return AutoMovieArchetypeDevice.create({ kind }, seed);
  }
  const findings: string[] = archetypeBandSweep(
    (
      [
        ["tablet", IPAD, 0.2486, 0.1795, [0.007, 0.007], [0.477, 0.481]],
        ["walkieTalkie", RADIO, 0.1277, 0.0615, [0.039, 0.044], [0.341, 0.406]],
      ] as const
    ).flatMap(
      ([
        kind,
        source,
        height,
        width,
        thickness,
        mass,
      ]): archetypeBandSweep.IRow[] => [
        {
          name: `${kind} height`,
          minimum: height,
          maximum: height,
          source,
          measure: (s: number): number =>
            archetypeExtent(device(kind, s), "y").size,
        },
        {
          name: `${kind} width`,
          minimum: width,
          maximum: width,
          source,
          measure: (s: number): number =>
            archetypeExtent(device(kind, s), "x").size,
        },
        {
          name: `${kind} thickness`,
          minimum: thickness[0],
          maximum: thickness[1],
          source,
          measure: (s: number): number =>
            archetypeExtent(device(kind, s), "z").size,
        },
        {
          name: `${kind} mass`,
          minimum: mass[0],
          maximum: mass[1],
          source,
          measure: (s: number): number => device(kind, s).body.mass,
        },
      ],
    ),
  );
  for (const seed of [0, 1, 2])
    for (const [kind, face] of [
      ["tablet", "screen"],
      ["walkieTalkie", "speaker"],
    ] as const) {
      const slab: ReturnType<typeof AutoMovieArchetypeDevice.create> = device(
        kind,
        seed,
      );
      const grip: ReturnType<typeof slab.affordance> = slab.affordance("grip");
      const front: ReturnType<typeof slab.affordance> = slab.affordance(face);
      if (
        Math.abs(
          grip.frame.translation.y - archetypeExtent(slab, "y").size / 2,
        ) > 1e-9 ||
        Math.abs(grip.aperture! - archetypeExtent(slab, "z").size) > 1e-9 ||
        Math.abs(front.frame.translation.z - archetypeExtent(slab, "z").high) >
          1e-9 ||
        Math.abs(front.width! - archetypeExtent(slab, "x").size) > 1e-9 ||
        Math.abs(front.depth! - archetypeExtent(slab, "y").size) > 1e-9
      )
        findings.push(
          `${kind}@${seed}: the grip or the ${face} is off its slab`,
        );
    }
  assert.deepEqual(
    findings,
    [],
    "the tablet and the walkie-talkie stay as published",
  );
});
