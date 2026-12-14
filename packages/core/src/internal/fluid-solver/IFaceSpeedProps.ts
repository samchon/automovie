/** One face's momentum inputs, with absent cells replaced by dry ghosts. */
export interface IFaceSpeedProps {
  previous: number;
  blocked: boolean;
  bedBefore: number;
  bedAfter: number;
  depthBefore: number;
  depthAfter: number;
  dry: number;
  gravity: number;
  dt: number;
  span: number;
  damping: number;
}
