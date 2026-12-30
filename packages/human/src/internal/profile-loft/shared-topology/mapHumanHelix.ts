import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { traceHumanHelixJoin } from "../face/traceHumanHelixJoin";
import { transportHumanColumns } from "./transportHumanColumns";

/**
 * The posterior wall climbs from the lobule along fourteen courses,
 * then traverses the four superior courses to the front attachment.
 * Keep that traversal common while fitting the crest to the individual
 * ear. Only the uninterrupted exposed arc supplies the named path.
 */
export function mapHumanHelix(
  ear: IHumanSkinSketch, helix: IHumanSkinSketch, columns: Float64Array, right: boolean,
  trace: typeof traceHumanHelixJoin = traceHumanHelixJoin,
) {
  const n = ear.rows[0]!.length;
  const m = columns.length;
  const rays = Float64Array.from({ length: n }, (_, i) => i);
  const exposed = trace(ear, helix, rays, right);
  let from = 0;
  let count = 0;
  let run = 0;
  for (let i = 0; i < n; ++i) {
    run = exposed[i] ? run + 1 : 0;
    if (run > count) {
      from = i + 1 - run;
      count = run;
    }
  }
  if (count < 2) return undefined;
  // Leave the two inferior corner intervals on the plate itself.
  const start = 2;
  const end = m / 2;
  const step = (columns[1]! - columns[0]!) / n;
  const direction = Math.sign(step - Math.round(step));
  const a = direction > 0 ? from : from + count - 1;
  const span = direction * (count - 1);
  const course = Float64Array.from(columns, (_, i) => {
    if (i >= start && i <= end) return a + span * ((i - start) / (end - start));
    const t = ((i + m - end) % m) / (m - end + start);
    return (a + span + (direction * n - span) * t + n) % n;
  });
  const sites = trace(ear, helix, course, right);
  for (let i = 0; i < m; ++i)
    if (i < start || i > end) sites[i] = undefined;
  if (sites.slice(start, end + 1).some((site) => !site)) return undefined;
  return { sites, start, end, travel: transportHumanColumns(columns, course, n) };
}
