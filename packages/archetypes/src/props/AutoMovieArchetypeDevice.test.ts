import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import {
  AutoMovieArchetypeCamera as Camera,
  AutoMovieArchetypeDevice as Device,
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
