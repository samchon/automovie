import type { IDetailForm } from "./IDetailForm";
import { bodies } from "./bodies";
import { pocket } from "./pocket";
import { slab } from "./slab";

/** A pane that lies back with rounded corners in the gasket round it. A design choice. */
export function pane(axis: IDetailForm.Axis): IDetailForm.Dress {
  const inner = [-0.45, 0.45] as const;
  return bodies(
    slab(
      axis,
      [
        [-0.5, 0],
        [0.5, 0],
      ],
      [
        pocket(-0.5, -0.2, inner, inner, 0.4),
        pocket(0.2, 0.5, inner, inner, 0.4),
      ],
    ),
  );
}
