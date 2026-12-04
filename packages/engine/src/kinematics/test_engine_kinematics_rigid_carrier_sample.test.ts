import { AutoMovieEngineRigidCarrierSample } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionPlayback,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

export function test_engine_kinematics_rigid_carrier_sample(): void {
  const frame: IAutoMovieRigidTransform = {
    position: { x: 0, y: 1, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const transform: IAutoMovieTransform = {
    translation: frame.position,
    rotation: frame.rotation,
    scale: { x: 1, y: 1, z: 1 },
  };
  const model: { id: string } = { id: "lift" };
  let calls: number = 0;
  function motion(): IAutoMovieRigidTransform {
    ++calls;
    return frame;
  }
  function point(): ReturnType<AutoMovieEngineRigidCarrierSample.Point> {
    ++calls;
    return (): IAutoMovieTransform => {
      ++calls;
      return transform;
    };
  }
  const interval: {
    start: number;
    end: number;
    contains: AutoMovieEngineRigidCarrierSample.IHold["contains"];
  } = {
    start: 0.5,
    end: 1.25,
    contains: (t: number): boolean => t >= 0.5 && t < 1.25,
  };
  const playback: IAutoMovieMotionPlayback<AutoMovieEngineRigidCarrierSample.IRead> =
    {
      sample: (): AutoMovieEngineRigidCarrierSample.IRead => {
        ++calls;
        return { frame, point: (): IAutoMovieTransform => transform };
      },
    };
  const source: AutoMovieEngineRigidCarrierSample.IBinding =
    AutoMovieEngineRigidCarrierSample.bind(
      model,
      motion,
      point,
      [interval],
      playback,
    );
  function prop(): IAutoMovieMotionHumanProp {
    return {
      subject: "lift",
      frame,
      points: {},
      motion: (): IAutoMovieRigidTransform => frame,
      point: () =>
        (): IAutoMovieMotionHumanProp.IPlacedPoint => ({
          point: frame.position,
          normal: { x: 0, y: 1, z: 0 },
        }),
    };
  }
  const accepted = AutoMovieEngineRigidCarrierSample.adapt(
    prop(),
    model,
    source.motion,
    source.point,
  );
  interval.end = 99;
  const hold: AutoMovieEngineRigidCarrierSample.IHold | undefined =
    AutoMovieEngineRigidCarrierSample.holds(accepted)?.[0];
  assert.ok(
    hold !== undefined &&
    hold !== interval &&
    hold.start === 0.5 &&
    hold.end === 1.25 &&
    hold.contains(0.5) &&
    !hold.contains(1.25) &&
    AutoMovieEngineRigidCarrierSample.playback(accepted) === playback &&
    calls === 0,
    "the clock and interval are borrowed without reading motion",
  );

  const wrongModel = AutoMovieEngineRigidCarrierSample.adapt(
    prop(),
    { ...model },
    source.motion,
    source.point,
  );
  const wrongSocket = AutoMovieEngineRigidCarrierSample.adapt(
    prop(),
    model,
    source.motion,
    (): ReturnType<typeof point> => point(),
  );
  assert.ok(
    AutoMovieEngineRigidCarrierSample.holds(wrongModel) === undefined &&
    AutoMovieEngineRigidCarrierSample.playback(wrongSocket) === undefined &&
    calls === 0,
    "a different identity or source reader carries no domains",
  );

  const changedPoint = AutoMovieEngineRigidCarrierSample.adapt(
    prop(),
    model,
    source.motion,
    source.point,
  );
  const independent = AutoMovieEngineRigidCarrierSample.adapt(
    prop(),
    model,
    source.motion,
    source.point,
  );
  accepted.motion = (): IAutoMovieRigidTransform => frame;
  changedPoint.point = () => (): undefined => undefined;
  assert.ok(
    AutoMovieEngineRigidCarrierSample.holds(accepted) === undefined &&
    AutoMovieEngineRigidCarrierSample.playback(accepted) === undefined &&
    AutoMovieEngineRigidCarrierSample.holds(changedPoint) === undefined &&
    AutoMovieEngineRigidCarrierSample.playback(changedPoint) === undefined &&
    AutoMovieEngineRigidCarrierSample.holds(independent)?.[0] === hold &&
    calls === 0,
    "either wrapper replacement revokes its own adapter's metadata",
  );
}
