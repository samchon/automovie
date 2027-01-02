import type {
  IAutoMovieModelDrawing,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMovieRigCoupling,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import type { IBentPart } from "../model-runtime/IBentPart";
import { bendIndex } from "../model-runtime/bendIndex";
import { bendModel } from "../model-runtime/bendModel";
import { invertFrame } from "../model-runtime/invertFrame";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { dot, subtract } from "../vectors/vector3";

interface IFreeSegment {
  readonly drawingForm?: IAutoMovieModelDrawing["form"];
  readonly controlName?: string;
  readonly linkId: string;
  readonly partId: string;
  readonly parent: string;
  readonly restInParent: IAutoMovieTransform;
  readonly hingeRange?: readonly [number, number];
  readonly form: IModelForm;
  readonly leafToHinge: IAutoMovieTransform;
  readonly frameInLink: IAutoMovieTransform;
  readonly coupling?: IAutoMovieRigCoupling;
}

/** Attach the held piece to its existing mount and each other piece to the pin before it. */
export function bendPartFree({
  bend, part, cells, shape, drawing, rootToMount, mountLink, allocateId, moments = true,
}: {
  readonly bend: IAutoMoviePartAssembly.IFreeBend.ISpec;
  readonly part: string;
  readonly cells: readonly IModelForm[];
  readonly shape: IAutoMoviePartLeaf.Shape;
  readonly drawing?: IAutoMovieModelDrawing["form"] | null;
  readonly rootToMount: IAutoMovieTransform;
  readonly mountLink: string;
  readonly allocateId: (preferred: string) => string;
  readonly moments?: boolean;
}): {
  readonly segments: readonly IFreeSegment[];
  readonly reattach: (frame: IAutoMovieTransform, point?: IAutoMovieVector3) =>
    { link: string; frame: IAutoMovieTransform; partId?: string };
} {
  const result: IBentPart = bendModel({ ...bend, part }, shape, cells, bend, moments);
  const surface = drawing?.type === "finish" ? { drawingForm: drawing } : {};
  const hinges: Map<string, IBentPart.IHinge> = new Map();
  const ids: Map<string, string> = new Map();
  for (const hinge of result.hinges) {
    hinges.set(hinge.id, hinge);
    ids.set(hinge.id, allocateId(hinge.id));
  }
  const segments: IFreeSegment[] = result.forms.map((form, index) => {
    const partId: string = allocateId(part + "#" + (index + 1));
    const owner: string | null = result.owners[index]!;
    if (owner === null)
      return {
        ...surface, partId, form, linkId: mountLink, parent: mountLink,
        restInParent: identity(), leafToHinge: rootToMount,
        frameInLink: compose(rootToMount, form.frame),
      };
    const pin: IBentPart.IHinge = hinges.get(owner)!;
    const linkId: string = ids.get(owner)!;
    const leafToHinge: IAutoMovieTransform = invertFrame(pin.frame);
    const parent: string = pin.parent === null ? mountLink : ids.get(pin.parent)!;
    const restInParent: IAutoMovieTransform = compose(
      pin.parent === null ? rootToMount : invertFrame(hinges.get(pin.parent)!.frame),
      pin.frame,
    );
    // Cells beyond the bending interval share the terminal hinge.
    if (result.owners[index - 1] === owner)
      return {
        ...surface, partId, linkId, parent, restInParent, form, leafToHinge,
        frameInLink: compose(leafToHinge, form.frame),
      };
    const coupling: IAutoMovieRigCoupling | undefined = result.by && {
      type: "table", id: allocateId(linkId + "#bend"),
      leader: result.by, follower: { of: linkId }, rows: pin.rows,
    };
    return {
      ...surface, partId, linkId, parent, restInParent, form, leafToHinge,
      frameInLink: compose(leafToHinge, form.frame),
      hingeRange: [-pin.travel, pin.travel] as const,
      ...(coupling ? { coupling } : { controlName: owner }),
    };
  });
  // Curved courses and fractional holds use the model's nearest span,
  // including its choice of side for a point exactly on a hinge.
  const axis: IAutoMovieVector3 = subtract(result.spans.at(-1)!.to, result.spans[0]!.from);
  return {
    segments,
    reattach(frame, point = frame.translation) {
      const index: number = cells.length > 1 || bend.wrap || typeof bend.held === "number"
        ? bendIndex({
            element: { id: part, shape }, forms: result.forms,
            frame: identity(), bend: result,
          }, part, point)
        : straightIndex(point);
      const segment: IFreeSegment = segments[index]!;
      return {
        link: segment.linkId, frame: compose(segment.leafToHinge, frame),
        partId: segment.partId,
      };
    },
  };

  function straightIndex(point: IAutoMovieVector3): number {
    let low: number = 0;
    let high: number = segments.length - 1;
    while (low < high) {
      const mid: number = Math.floor((low + high) / 2);
      if (dot(subtract(point, result.spans[mid]!.to), axis) > 0)
        low = mid + 1;
      else high = mid;
    }
    return low;
  }
}
