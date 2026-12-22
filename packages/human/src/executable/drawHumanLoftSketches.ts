import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

import { HUMAN_LOFT_PRESET } from "../internal/profile-loft/HUMAN_LOFT_PRESET";
import type { IHumanLoftPart } from "../internal/profile-loft/IHumanLoftPart";
import { placeHumanLoftPart } from "../internal/profile-loft/placeHumanLoftPart";
import { simplifyHumanLoftPreset } from "../internal/profile-loft/simplifyHumanLoftPreset";

/**
 * Draw the sketches of the loft preset alone, without a surface, as one HTML
 * page. The first argument is the file. Every number after it adds a row with
 * the preset reduced to that deviation in cells of each part.
 *
 * Nothing is lofted or meshed. The lines join the points of a sketch directly,
 * and the close views mark the points.
 */
const [file, ...deviations] = process.argv.slice(2) as [string, ...string[]];
const { parts, joints } = HUMAN_LOFT_PRESET;
const page: string = [
  "<!doctype html>", "<meta charset=\"utf-8\">",
  "<style>h3{margin:12px 0 4px}div{display:flex;flex-wrap:wrap;gap:8px}figure{margin:0}canvas{display:block}</style>",
  "<body><script>", `(${show.toString()})(${JSON.stringify([
    ["drawn", pack(parts)],
    ...deviations.map((word) => [`deviation ${word} cell`, pack(simplifyHumanLoftPreset(HUMAN_LOFT_PRESET, Number(word)))]),
  ])})`, "</script>",
].join("\n");
mkdirSync(dirname(resolve(file)), { recursive: true });
writeFileSync(file, page);

/** Sketches of every part: name, points per sketch, number of points drawn and places in tenths of a millimetre. */
function pack(drawn: Readonly<Record<string, IHumanLoftPart>>): [string, number, number, string][] {
  return Object.entries(drawn).map(([name, part]) => {
    const rows: readonly (readonly AutoMovieVector3Tuple[])[] = placeHumanLoftPart(part, joints).rows;
    const places: Int16Array = Int16Array.from(rows.flat(2), (value) => Math.round(10 * value));
    return [
      name, rows[0]!.length, part.profiles.reduce((sum, { points }) => sum + points.length, 0),
      Buffer.from(places.buffer).toString("base64"),
    ];
  });
}

/** Runs in the page. */
function show(presets: [string, [string, number, number, string][]][]): void {
  /** Title, axis across, whether it turns, lowest and highest places in millimetres, parts and point size. */
  const views: [string, number, number, [number, number, number, number], RegExp, number][] = [
    ["front", 0, 1, [-250, 510, -10, 1710], /./, 0],
    ["side", 2, 1, [-180, 260, -10, 1710], /./, 0],
    ["head, side", 2, 1, [-90, 150, 1420, 1700], /head|ear|lid|lip|globe|nostril/, 1],
    ["hand, side", 2, 1, [90, 270, 850, 1030], /arm|thumb|^index(Nail)?$|^middle(Nail)?$|^ring(Nail)?$|pinky/, 1.4],
  ];
  const ink: string = getComputedStyle(document.body).color;
  for (const [title, parts] of presets) {
    const head: HTMLElement = document.createElement("h3");
    head.textContent = `${title}: ${parts.reduce((sum, [, , count]) => sum + count, 0)} sketch points`;
    const line: HTMLElement = document.createElement("div");
    document.body.append(head, line);
    for (const [name, across, turn, [left, right, low, high], wanted, dot] of views) {
      const scale: number = Math.min(520 / (high - low), 460 / (right - left));
      const canvas: HTMLCanvasElement = document.createElement("canvas");
      const [width, height] = [(right - left) * scale, (high - low) * scale];
      [canvas.width, canvas.height] = [2 * width, 2 * height];
      canvas.style.cssText = `width:${width}px;height:${height}px`;
      const figure: HTMLElement = document.createElement("figure");
      const caption: HTMLElement = document.createElement("figcaption");
      caption.textContent = name;
      figure.append(caption, canvas);
      line.append(figure);
      const pen: CanvasRenderingContext2D = canvas.getContext("2d")!;
      pen.scale(2 * scale, 2 * scale);
      pen.lineWidth = 0.5 / scale;
      for (const [part, wide, , packed] of parts) {
        if (!wanted.test(part)) continue;
        const places: Int16Array = new Int16Array(Uint8Array.from(atob(packed), (c) => c.charCodeAt(0)).buffer);
        const at = (i: number): [number, number] =>
          [turn * (places[3 * i + across]! / 10) - left, high - places[3 * i + 1]! / 10];
        for (let from = 0; from < places.length / 3; from += wide) {
          pen.strokeStyle = ink;
          pen.beginPath();
          for (let j = 0; j <= wide; ++j) pen.lineTo(...at(from + j % wide));
          pen.stroke();
          pen.fillStyle = "#e5484d";
          for (let j = 0; j < wide && dot; ++j) {
            const [x, y] = at(from + j);
            pen.fillRect(x - dot / scale / 2 * 1.6, y - dot / scale / 2 * 1.6, dot / scale * 1.6, dot / scale * 1.6);
          }
        }
      }
    }
  }
}
