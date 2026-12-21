---
name: prompting
description: Writes documents and agent instructions, and organizes skills.
---

# Prompting

Change `AGENTS.md` or a skill only on the user's explicit order; otherwise propose the change.

Keep a sentence in `AGENTS.md` or a skill only if it passes all three tests:

1. It is the field's standard practice or a recorded decision. A project decision lives only in the project's skill for decisions or in the owning folder's `AGENTS.md`. A policy the user chose for how agents work, such as a team size, an interval, an authorization, push or commit rule, or a language or naming ban, is a recorded decision wherever it lives.
2. It holds for every task of its kind, not for one session, campaign or incident.
3. It states what to do or check.

A sentence that describes the current implementation, such as a constant the code holds, a revision hash, a formula the code implements, an API call order or a folder inventory the tree shows, fails the third test. Delete it and keep only the practice sentence. Never update it to match the code. A fixed number or wording that reads like a preference is no reason to delete a recorded decision.

| Read | For |
| --- | --- |
| [Documentation](documentation.md) | Write a document, comment, issue or pull request |
| [Instruction writing](instructions.md) | Write or revise agent instructions |
| [Skill structure](structure.md) | Organize entry files, skills or their links |
