import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeStageBayonet } from "../../models/weapons/AutoMovieArchetypeStageBayonet";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { SOCKET_BAYONET_FORM } from "./SOCKET_BAYONET_FORM";

type Dimension = AutoMovieArchetypeStageBayonet.Dimension;
type Drawing = IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>;
type Point = readonly [out: Angle, along: Angle];

type Angle = IAutoMovieModelDeclaration.IExpression<Dimension>;

const { collar: COLLAR, hollow: HOLLOW, taper: TAPER } = SOCKET_BAYONET_FORM;

/** The round slotted socket and the hollow three-edged blade of a socket bayonet for the stage. */
export function drawSocketBayonet(
  barrelRadius: number,
  { blade, socket, width, back, ridge, wall, gap, slot, slotEnd }: Readonly<AutoMovieArchetypeStageBayonet.IBuild>,
): readonly Drawing[] {
  const times = scaled<Dimension>;
  const plus = sum<Dimension>;
  const less = difference<Dimension>;
  const bore = plus(barrelRadius, gap);
  const middle = plus(bore, times(0.5, wall));
  const ring = (at: number, proud: number) => ({
    y: times(less(at, 1), socket),
    outer: plus(bore, times(plus(1, proud), wall)),
  });
  const rings = COLLAR.map(([at, proud]) => ring(at, proud));
  const upper = { x: 0, y: middle };
  // The slot has parallel sides. Its angle changes at each radius, including the collar.
  const opening = (radius: Angle): Angle => ({
    function: "asin", of: quotient<Dimension>(times(0.5, slot), radius),
  });
  const wallForm = (
    center: { x: Angle; y: Angle },
    rows: readonly { y: Angle; outer: Angle }[],
    sector: (radius: Angle) => readonly [Angle, Angle],
    segments: number,
  ) => AutoMovieArchetypeSketch.loft<Dimension>(rows.map(({ y, outer }) => {
    const arc = (radius: Angle, inside: boolean) => {
      const [start, end] = sector(radius);
      return {
        center,
        radii: { x: radius, y: radius },
        from: inside ? end : start,
        to: inside ? start : end,
        segments,
        start: { corner: true },
        end: { corner: true },
      };
    };
    return AutoMovieArchetypeSketch.section<Dimension>(y, [arc(outer, false), arc(bore, true)]);
  }));
  // The three rectangular support cells are centred halfway up the socket.
  const whole = (x: Angle, z: Angle, angle: number) => wallForm(
    { x, y: z },
    rings.map(({ y, outer }) => ({ y: plus(y, times(0.5, socket)), outer })),
    () => [less(angle, 45), plus(angle, 45)],
    6,
  );
  // The upper extrusion's origin is at the mouth, level with the shoulder.
  const slotted = [...rings.slice(0, -1), { y: times(-1, slotEnd), outer: plus(bore, wall) }];
  const side = times(0.5, width);
  /** Edge, ridge, edge, with a hollow in both faces between them. */
  const section: readonly Point[] = [
    [times(-1, back), times(-1, side)],
    ...HOLLOW.map(([way, left]): Point => [times(left, less(times(way, ridge), times(less(1, way), back))), times(-left, times(less(1, way), side))]),
    [ridge, 0],
    ...[...HOLLOW].reverse().map(([way, left]): Point => [times(left, less(times(way, ridge), times(less(1, way), back))), times(left, times(less(1, way), side))]),
    [times(-1, back), side],
  ];
  return [
    { part: "socket-left", form: whole(times(-1, middle), 0, 0) },
    { part: "socket-right", form: whole(middle, 0, 180) },
    { part: "socket-lower", form: whole(0, times(-1, middle), 90) },
    {
      part: "socket-upper",
      form: AutoMovieArchetypeSketch.group<Dimension>([
        {
          form: wallForm(upper, [{ y: times(-1, slotEnd), outer: plus(bore, wall) }, ring(1, 0)],
            () => [-135, -45], 6),
        },
        { form: wallForm(upper, slotted, (r) => [-135, difference<Dimension>(-90, opening(r))], 3) },
        { form: wallForm(upper, slotted, (r) => [sum<Dimension>(-90, opening(r)), -45], 3) },
      ]),
    },
    {
      part: "blade",
      form: AutoMovieArchetypeSketch.sweep<Dimension>({
        correspondence: "parameter",
        spine: {
          points: [
            { x: 0, y: 0, z: 0 },
            { x: 0, y: blade, z: 0 },
          ],
          normal: { x: 0, y: 0, z: 1 },
        },
        stations: TAPER.map(([at, left]) => ({
          at,
          section: {
            type: "polygon",
            points: section.map(([z, x]) => ({ x: times(left, z), y: times(left, x) })),
          },
        })),
      }),
    },
  ];
}
