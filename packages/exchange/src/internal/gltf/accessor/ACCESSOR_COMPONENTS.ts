import type { IAccessorComponent } from "./IAccessorComponent";

/**
 * Storage of each glTF accessor component type, by its `componentType`.
 *
 * @reference Khronos glTF 2.0 specification, sections 3.6.2.2 "Accessor Data
 *   Types" and 3.11 "Animations" for the normalized integers.
 */
export const ACCESSOR_COMPONENTS: ReadonlyMap<number, IAccessorComponent> =
  new Map<number, IAccessorComponent>([
    [
      5120,
      {
        bytes: 1,
        maximum: 127,
        read: (view: DataView, at: number): number => view.getInt8(at),
      },
    ],
    [
      5121,
      {
        bytes: 1,
        maximum: 255,
        read: (view: DataView, at: number): number => view.getUint8(at),
      },
    ],
    [
      5122,
      {
        bytes: 2,
        maximum: 32767,
        read: (view: DataView, at: number): number => view.getInt16(at, true),
      },
    ],
    [
      5123,
      {
        bytes: 2,
        maximum: 65535,
        read: (view: DataView, at: number): number => view.getUint16(at, true),
      },
    ],
    [
      5125,
      {
        bytes: 4,
        maximum: null,
        read: (view: DataView, at: number): number => view.getUint32(at, true),
      },
    ],
    [
      5126,
      {
        bytes: 4,
        maximum: null,
        read: (view: DataView, at: number): number => view.getFloat32(at, true),
      },
    ],
  ]);
