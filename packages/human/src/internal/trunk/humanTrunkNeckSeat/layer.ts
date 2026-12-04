import { AutoMovieEngineLoftFrameSource, AutoMovieEngineLoftSection, AutoMovieEngineLoftSectionConnect, AutoMovieEngineLoftSectionSource } from "@automovie/engine";
import type { IAutoMovieLoftChain, IAutoMovieLoftSectionFrame } from "@automovie/interface";

export function layer(neck: IAutoMovieLoftChain): IAutoMovieLoftChain.ILayer {
  const a: IAutoMovieLoftChain.ILayer = neck.layers[0]!;
  const b: IAutoMovieLoftChain.ILayer = neck.layers[1]!;
  const H: number = b.y - a.y;
  AutoMovieEngineLoftFrameSource.validate(a);
  if (
    a.frame !== undefined &&
    (a.frame.origin[1] !== a.y ||
      a.frame.u.some((v: number, i: number): boolean => v !== [1, 0, 0][i]) ||
      a.frame.v.some((v: number, i: number): boolean => v !== [0, 0, 1][i]) ||
      a.frameSlopes === undefined ||
      a.frameCurvatures === undefined)
  )
    throw new Error(
      "The old trunk needs a regular level +X/+Z neck boundary at the same world height",
    );
  const frame: IAutoMovieLoftSectionFrame = a.frame ?? {
    origin: [0, a.y, 0],
    u: [1, 0, 0],
    v: [0, 0, 1],
  };
  const frameSlopes: IAutoMovieLoftSectionFrame = a.frameSlopes ?? {
    origin: [0, 1, 0],
    u: [0, 0, 0],
    v: [0, 0, 0],
  };
  const frameCurvatures: IAutoMovieLoftSectionFrame = a.frameCurvatures ?? {
    origin: [0, 0, 0],
    u: [0, 0, 0],
    v: [0, 0, 0],
  };
  if (
    frameSlopes.origin[1] !== 1 ||
    frameCurvatures.origin[1] !== 0 ||
    [
      ...frameSlopes.u,
      ...frameSlopes.v,
      ...frameCurvatures.u,
      ...frameCurvatures.v,
    ].some((value: number): boolean => value !== 0)
  )
    throw new Error(
      "The old trunk needs unit world-height station speed and a fixed +X/+Z boundary basis through second order",
    );
  if (
    (a.lift !== undefined && a.liftSlopes === undefined) ||
    (a.lift === undefined && a.liftCurvatures !== undefined)
  )
    throw new Error("The neck boundary has incomplete lift station jets");

  // A cubic Hermite interval of width H with end values f0, f1 and slopes
  // m0, m1 has f'' at its start of (6 (f1 - f0) / H - 4 m0 - 2 m1) / H.
  const curvatures: number[] = a.coefficients.map(
    (f0: number, i: number): number =>
      a.curvatures !== undefined
        ? a.curvatures[i]!
        : (6 * (b.coefficients[i]! - f0)) / (H * H) -
          (4 * a.slopes[i]! + 2 * b.slopes[i]!) / H,
  );

  const boundary: IAutoMovieLoftChain.ILayer = {
    y: a.y,
    coefficients: [...a.coefficients],
    slopes: [...a.slopes],
    curvatures,
    frame,
    frameSlopes,
    frameCurvatures,
    ...(a.frameSource === undefined ? {} : { frameSource: a.frameSource }),
    ...(a.coefficientSource === undefined
      ? {}
      : { coefficientSource: a.coefficientSource }),
    ...(a.view === undefined ? {} : { view: a.view }),
    ...(a.lift !== undefined
      ? { lift: [...a.lift], liftSlopes: [...a.liftSlopes!] }
      : {}),
    ...(a.liftCurvatures === undefined
      ? {}
      : { liftCurvatures: [...a.liftCurvatures] }),
  };
  if (AutoMovieEngineLoftSection.present(neck)) {
    const fieldResult = AutoMovieEngineLoftSectionConnect.capture(neck, a.y);
    if (!fieldResult.success) throw new Error(fieldResult.reason);
    const field = fieldResult.value;
    boundary.sectionSource = AutoMovieEngineLoftSectionSource.bind(boundary, field);
  }
  return boundary;
}
