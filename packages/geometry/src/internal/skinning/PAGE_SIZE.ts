// Sixteen pages cover the cold mouth fixture's combined tongueOut queue
// and over 97% of its helper visits. Page buffers cost at most 2.625 MiB
// with frames and 1.5 MiB without. Until collection, a call that needs
// both phases can have allocated 4.125 MiB across them.
export const PAGE_SIZE: number = 1024;
