import { RENDER_REPORT_FORMAT } from "../../render/RENDER_REPORT_FORMAT";

const PUBLISHED = {
  format: RENDER_REPORT_FORMAT,
  subject: "scene",
  revision: "revision",
  status: "published",
  output: "film.mp4",
  video: "film.mp4",
  source: { file: ".render-fixture/film.mp4", sha256: "0".repeat(64) },
  frames: [],
  delivery: null,
};

/** A published report of `film.mp4` with the given fields in place of its own. */
export function createRenderReport<Fields extends object>(
  fields: Fields,
): Omit<typeof PUBLISHED, keyof Fields> & Fields {
  return { ...PUBLISHED, ...fields };
}
