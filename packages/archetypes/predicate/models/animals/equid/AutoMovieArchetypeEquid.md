# src/models/animals/equid/AutoMovieArchetypeEquid.ts#AutoMovieArchetypeEquid.equid

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Omitting `detail` keeps the original surfaces. `detail: "high"` selects rigid lofts. The poll and nose define the head axis. The two ear plates, when present, taper above their own hinges.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The head profiles use the body measurements. The drawn reins pass round the neck strut on the side of their respective bit rings. The guide has the radius of the neck plus half a rein's width. Only the run from the neck to the bit takes slack. The compiler routes both lines, while measured cords keep their independent physical attachments.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/animals/equid/AutoMovieArchetypeEquid.test.ts` compares a saddled animal's sites as the head and stirrups move in both modes. `src/internal/tack/declareReins.test.ts` checks both bit ends, grip overhangs, slack and the drawn surfaces against the neck at three head angles, three line widths and four fits or lengths. `src/executable/cases/limpCords.test.ts` checks the measured reins' fastenings.

- satisfied: true
