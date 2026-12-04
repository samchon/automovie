export function offset(front: number, ahead: number, behind: number): number {
  return front * (ahead + behind) - ahead;
}
