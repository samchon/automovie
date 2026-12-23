import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";

/** Admit a draft's H.264 raster, sample rate and separate playback speed. */
export function readRenderDraftOptions(
  dimensions: string | undefined,
  rate: string | undefined,
  speed: string,
  overlay: boolean,
): AutoMovieHostRender.IDraftRequest {
  const slowMotion: number = Number(speed);
  if (!/^(?:0?\.\d+|1(?:\.0+)?)$/u.test(speed) || slowMotion <= 0)
    throw new Error(
      `Render --slow-motion "${speed}" needs a playback speed above 0 and at most 1`,
    );
  return {
    size: dimensions === undefined ? null : readSize(dimensions),
    fps: rate === undefined ? null : readRate(rate),
    slowMotion,
    overlay,
  };
}

/** A sample rate as a positive decimal. */
function readRate(text: string): number {
  const rate: number = Number(text);
  if (!/^(?:\d+\.?\d*|\.\d+)$/u.test(text) || rate <= 0)
    throw new Error(`Render --fps "${text}" needs a positive sample rate`);
  return rate;
}

/** The encoder halves both chroma axes, so each edge is an even pixel count. */
function readSize(text: string): AutoMovieHostRender.IDraftSize {
  const match: RegExpExecArray | null = /^([1-9]\d*)x([1-9]\d*)$/u.exec(text);
  if (match === null)
    throw new Error(
      `Render --size "${text}" needs an even <width>x<height> raster`,
    );
  const width: number = Number(match[1]);
  const height: number = Number(match[2]);
  if (
    !Number.isSafeInteger(width) ||
    !Number.isSafeInteger(height) ||
    width % 2 !== 0 ||
    height % 2 !== 0
  )
    throw new Error(
      `Render --size "${text}" needs positive even pixel dimensions`,
    );
  return { width, height };
}
