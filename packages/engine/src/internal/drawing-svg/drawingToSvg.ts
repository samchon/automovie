import type { AutoMovieDrawingRole, IAutoMovieDrawingAnnotation, IAutoMovieDrawingDimension, IAutoMovieDrawingExtent, IAutoMovieDrawingGap, IAutoMovieDrawingLine, IAutoMovieDrawingOpeningMark, IAutoMovieDrawingPoint, IAutoMovieDrawingRegion, IAutoMovieDrawingToSvg } from "@automovie/interface";

import type { IDrawingToSvgAtResult } from "./IDrawingToSvgAtResult";
import type { IDrawingToSvgFrom } from "./IDrawingToSvgFrom";
import type { IDrawingToSvgFromShape } from "./IDrawingToSvgFromShape";
import type { IDrawingToSvgPlaced } from "./IDrawingToSvgPlaced";
import type { IDrawingToSvgPlacedShape } from "./IDrawingToSvgPlacedShape";
import type { SvgAttribute } from "./SvgAttribute";
import { DRAWING_ROLES } from "../drawing-linework/DRAWING_ROLES";
import { DRAWING_SVG_MARGIN } from "./DRAWING_SVG_MARGIN";
import { escapeXml } from "./escapeXml";
import { svgNumber } from "./svgNumber";
import { svgTag } from "./svgTag";

export function drawingToSvg(props: IAutoMovieDrawingToSvg.IProps): string {
  const { drawing, view } = props;
  if (view.id !== drawing.view)
    throw new Error(
      `drawing "${drawing.view}" cannot be drawn with the pen of view "${view.id}"`,
    );
  for (const role of DRAWING_ROLES) {
    const weight: number = view.style.weights[role];
    if (weight <= 0)
      throw new Error(
        `drawing view "${view.id}" ${role} stroke weight must be > 0, but was ${weight}`,
      );
    for (const dash of view.style.dashes[role])
      if (dash <= 0)
        throw new Error(
          `drawing view "${view.id}" ${role} dash pattern must hold only numbers > 0, but held ${dash}`,
        );
  }
  if (view.style.textHeight <= 0)
    throw new Error(
      `drawing view "${view.id}" text height must be > 0, but was ${view.style.textHeight}`,
    );

  const perMetre: number = 1000 / drawing.scale;
  const extent: IAutoMovieDrawingExtent = drawing.extent ?? {
    min: { x: 0, y: 0 },
    max: { x: 0, y: 0 },
  };
  const width: number =
    (extent.max.x - extent.min.x) * perMetre +
    DRAWING_SVG_MARGIN * 2;
  const height: number =
    (extent.max.y - extent.min.y) * perMetre +
    DRAWING_SVG_MARGIN * 2;
  function at(point: IAutoMovieDrawingPoint): IDrawingToSvgAtResult {
    return {
      x: svgNumber(
        (point.x - extent.min.x) * perMetre + DRAWING_SVG_MARGIN,
      ),
      y: svgNumber(
        (extent.max.y - point.y) * perMetre + DRAWING_SVG_MARGIN,
      ),
    };
  }
  function points(polygon: readonly IAutoMovieDrawingPoint[]): string {
    return polygon
      .map((point: IAutoMovieDrawingPoint): string => {
        const placed: IDrawingToSvgPlaced = at(point);
        return `${placed.x},${placed.y}`;
      })
      .join(" ");
  }
  function stroke(role: AutoMovieDrawingRole): string {
    return svgNumber(view.style.weights[role]);
  }

  const body: string[] = [
    ...drawing.regions.map((region: IAutoMovieDrawingRegion): string =>
      svgTag("polygon", [
        ["class", "automovie-region"],
        ["data-space", region.space],
        ["data-cell", region.cell],
        ["data-kind", region.kind],
        ["data-finish", region.finish ?? ""],
        ["data-area", svgNumber(region.area)],
        ["points", points(region.polygon)],
        ["fill", "currentColor"],
        ["fill-opacity", "0.06"],
        ["stroke", "none"],
      ]),
    ),
    ...drawing.lines.map((line: IAutoMovieDrawingLine): string => {
      const from: IDrawingToSvgFrom = at(line.from);
      const to: { x: string; y: string } = at(line.to);
      const dashes: readonly number[] = view.style.dashes[line.role];
      return svgTag("line", [
        ["class", "automovie-line"],
        ["data-owner", line.owner],
        ["data-space", line.space ?? ""],
        ["data-layer", line.layer],
        ["data-role", line.role],
        ["x1", from.x],
        ["y1", from.y],
        ["x2", to.x],
        ["y2", to.y],
        ["stroke", "currentColor"],
        ["stroke-width", stroke(line.role)],
        ...(dashes.length === 0
          ? []
          : [["stroke-dasharray", dashes.map(svgNumber).join(",")] as SvgAttribute]),
      ]);
    }),
    ...drawing.openings.map((mark: IAutoMovieDrawingOpeningMark): string => {
      const identity: SvgAttribute[] = [
        ["class", "automovie-opening"],
        ["data-opening", mark.opening],
        ["data-boundary", mark.boundary],
        ["data-kind", mark.kind],
        ["data-fill", mark.fill ?? ""],
        ["data-basis", mark.basis],
        ["data-width", mark.width === null ? "" : svgNumber(mark.width)],
        ["data-height", mark.height === null ? "" : svgNumber(mark.height)],
      ];
      // An opening with no outline is still carried, because the schedule
      // counts it and the sheet must agree about how many openings exist.
      return mark.polygon.length < 3
        ? svgTag("g", identity)
        : svgTag("polygon", [
            ...identity,
            ["points", points(mark.polygon)],
            ["fill", "none"],
            ["stroke", "currentColor"],
            ["stroke-width", stroke("cut")],
          ]);
    }),
    ...drawing.dimensions.map(
      (dimension: IAutoMovieDrawingDimension): string => {
        if (dimension.status === "stale")
          return svgTag("g", [
            ["class", "automovie-dimension"],
            ["data-id", dimension.id],
            ["data-status", "stale"],
            ["data-reason", dimension.reason ?? ""],
          ]);
        const from: IDrawingToSvgFromShape = at(dimension.from!);
        const to: { x: string; y: string } = at(dimension.to!);
        return svgTag("line", [
          ["class", "automovie-dimension"],
          ["data-id", dimension.id],
          ["data-status", "resolved"],
          ["data-measure", dimension.measure],
          ["data-value", svgNumber(dimension.value!)],
          ["x1", from.x],
          ["y1", from.y],
          ["x2", to.x],
          ["y2", to.y],
          ["stroke", "currentColor"],
          ["stroke-width", stroke("projected")],
        ]);
      },
    ),
    ...drawing.annotations.map(
      (annotation: IAutoMovieDrawingAnnotation): string => {
        if (annotation.status === "stale")
          return svgTag("g", [
            ["class", "automovie-annotation"],
            ["data-id", annotation.id],
            ["data-status", "stale"],
            ["data-reason", annotation.reason ?? ""],
          ]);
        const placed: IDrawingToSvgPlacedShape = at(annotation.at!);
        return `  ${svgTag(
        "text",
        [
          ["class", "automovie-annotation"],
          ["data-id", annotation.id],
          ["data-status", "resolved"],
          ["x", placed.x],
          ["y", placed.y],
          ["font-size", svgNumber(view.style.textHeight)],
          ["fill", "currentColor"],
        ],
        false,
      )}${escapeXml(annotation.text)}</text>`;
      },
    ),
    ...drawing.gaps.map((gap: IAutoMovieDrawingGap): string =>
      svgTag("g", [
        ["class", "automovie-gap"],
        ["data-subject", gap.subject],
        ["data-status", gap.status],
        ["data-reason", gap.reason],
        ["data-remedy", gap.remedy],
      ]),
    ),
  ];

  return [
    svgTag(
      "svg",
      [
        ["xmlns", "http://www.w3.org/2000/svg"],
        ["width", `${svgNumber(width)}mm`],
        ["height", `${svgNumber(height)}mm`],
        ["viewBox", `0 0 ${svgNumber(width)} ${svgNumber(height)}`],
        ["data-automovie-protocol", drawing.protocol],
        ["data-automovie-view", drawing.view],
        ["data-automovie-environment", drawing.environment],
        ["data-automovie-projection", drawing.projection],
        ["data-automovie-discipline", drawing.discipline],
        ["data-automovie-scale", svgNumber(drawing.scale)],
        ["data-automovie-digest", drawing.digest],
      ],
      false,
    ),
    ...body,
    "</svg>",
  ].join("\n");
}
